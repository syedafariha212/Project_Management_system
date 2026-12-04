import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import AcademicRecord from "../models/AcademicRecord";
import Examination from "../models/Examination";
import Result from "../models/Result";
import Subject from "../models/Subject";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";
import type { AcademicOverviewResponse } from "../shared/types";

void Subject;

const router = Router();

router.get(
  "/overview/:studentId",
  requireAuth,
  async (req: Request<{ studentId: string }>, res: Response<AcademicOverviewResponse | { message: string }>) => {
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

      const student = await User.findById(studentId).select("dept role isActive");
      if (!student || !student.isActive) {
        res.status(404).json({ message: "Student account was not found." });
        return;
      }

      const [records, publishedResults, upcomingExaminations] = await Promise.all([
        AcademicRecord.find({ student: student._id })
          .populate("subject", "name code credits")
          .sort({ semester: -1, updatedAt: -1 })
          .lean(),
        Result.find({ student: student._id, published: true })
          .sort({ semester: -1 })
          .lean(),
        Examination.find({
          department: student.dept,
          date: { $gte: new Date() },
        })
          .populate("subject", "name code")
          .sort({ date: 1, startTime: 1 })
          .limit(6)
          .lean(),
      ]);

      const totalSubjects = new Set(records.map((record) => String(record.subject))).size;
      const semesters = records.map((record) => record.semester);
      const currentSemester = semesters.length ? Math.max(...semesters) : null;
      const latestResult = publishedResults[0];
      const completedCredits = publishedResults.reduce(
        (total, result) => total + (result.completedCredits || 0),
        0
      );
      const pendingCredits = latestResult?.pendingCredits ?? 0;

      const subjectPerformance = records
        .filter((record) => record.subject)
        .slice(0, 8)
        .map((record) => {
          const subject = record.subject as unknown as {
            _id: mongoose.Types.ObjectId;
            name: string;
            code: string;
            credits: number;
          };
          return {
            subjectId: subject._id.toString(),
            name: subject.name,
            code: subject.code,
            credits: subject.credits,
            grade: record.grade || null,
            status: record.status,
          };
        });

      const recentMarks = records
        .filter((record) => record.subject)
        .slice(0, 5)
        .map((record) => {
          const subject = record.subject as unknown as { name: string; code: string };
          return {
            subjectName: subject.name,
            subjectCode: subject.code,
            ia1: record.internalMarks?.ia1 ?? null,
            ia2: record.internalMarks?.ia2 ?? null,
            assignment: record.internalMarks?.assignment ?? null,
            practical: record.internalMarks?.practical ?? null,
          };
        });

      const examinationData = upcomingExaminations
        .filter((examination) => examination.subject)
        .map((examination) => {
          const subject = examination.subject as unknown as { name: string; code: string };
          return {
            id: examination._id.toString(),
            title: examination.title,
            subjectName: subject.name,
            subjectCode: subject.code,
            type: examination.type,
            date: examination.date.toISOString(),
            startTime: examination.startTime,
            durationMinutes: examination.durationMinutes,
            venue: examination.venue,
          };
        });

      res.json({
        message: "Academic overview loaded.",
        summary: {
          currentSemester,
          totalSubjects,
          sgpa: latestResult?.sgpa ?? null,
          cgpa: latestResult?.cgpa ?? null,
          completedCredits,
          pendingCredits,
        },
        subjectPerformance,
        recentMarks,
        upcomingExaminations: examinationData,
      });
    } catch (error) {
      console.error("Academic overview error:", error);
      const detail = error instanceof Error ? error.message : "Unknown server error";
      res.status(500).json({
        message: process.env.NODE_ENV === "production"
          ? "Could not load academic information."
          : `Could not load academic information: ${detail}`,
      });
    }
  }
);

export default router;
