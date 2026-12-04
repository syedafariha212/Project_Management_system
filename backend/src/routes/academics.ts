import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import AcademicRecord from "../models/AcademicRecord";
import Examination from "../models/Examination";
import Result from "../models/Result";
import Subject from "../models/Subject";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";

void Subject;
const router = Router();

router.get("/overview/:studentId", requireAuth, async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.isObjectIdOrHexString(studentId)) {
      res.status(400).json({ message: "Invalid student identifier." });
      return;
    }
    if (req.auth?.sub !== studentId) {
      res.status(403).json({ message: "You can only view your own academic record." });
      return;
    }
    const student = await User.findById(studentId).select("dept isActive");
    if (!student || !student.isActive) {
      res.status(404).json({ message: "Student account was not found." });
      return;
    }
    const [records, publishedResults, examinations] = await Promise.all([
      AcademicRecord.find({ student: student._id })
        .populate("subject", "name code credits")
        .sort({ semester: -1, updatedAt: -1 })
        .lean(),
      Result.find({ student: student._id, published: true }).sort({ semester: -1 }).lean(),
      Examination.find({ department: student.dept, date: { $gte: new Date() } })
        .populate("subject", "name code")
        .sort({ date: 1, startTime: 1 })
        .limit(6)
        .lean(),
    ]);
    const semesters = records.map((record: any) => record.semester);
    const latestResult = publishedResults[0] as any;
    const subjectPerformance = records.filter((record: any) => record.subject).slice(0, 8).map((record: any) => {
      const subject = record.subject;
      return {
        subjectId: subject._id.toString(),
        name: subject.name,
        code: subject.code,
        credits: subject.credits,
        grade: record.grade || null,
        status: record.status,
      };
    });
    const recentMarks = records.filter((record: any) => record.subject).slice(0, 5).map((record: any) => ({
      subjectName: record.subject.name,
      subjectCode: record.subject.code,
      ia1: record.internalMarks?.ia1 ?? null,
      ia2: record.internalMarks?.ia2 ?? null,
      assignment: record.internalMarks?.assignment ?? null,
      practical: record.internalMarks?.practical ?? null,
    }));
    const upcomingExaminations = examinations.filter((item: any) => item.subject).map((item: any) => ({
      id: item._id.toString(),
      title: item.title,
      subjectName: item.subject.name,
      subjectCode: item.subject.code,
      type: item.type,
      date: item.date.toISOString(),
      startTime: item.startTime,
      durationMinutes: item.durationMinutes,
      venue: item.venue,
    }));
    res.json({
      message: "Academic overview loaded.",
      summary: {
        currentSemester: semesters.length ? Math.max(...semesters) : null,
        totalSubjects: new Set(records.map((record: any) => String(record.subject))).size,
        sgpa: latestResult?.sgpa ?? null,
        cgpa: latestResult?.cgpa ?? null,
        completedCredits: publishedResults.reduce((total, result: any) => total + (result.completedCredits || 0), 0),
        pendingCredits: latestResult?.pendingCredits ?? 0,
      },
      subjectPerformance,
      recentMarks,
      upcomingExaminations,
    });
  } catch (error) {
    console.error("Academic overview error:", error);
    res.status(500).json({ message: "Could not load academic information." });
  }
});

export default router;
