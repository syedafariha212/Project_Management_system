import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Compass,
  Copy,
  FileText,
  Heart,
  Layers3,
  MessageCircle,
  Orbit,
  Plus,
  Radio,
  Repeat2,
  Search,
  Send,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
} from "lucide-react";
import AppShell from "../components/AppShell";
import MusicDiscoveryPage from "./MusicDiscoveryPage";
import { useAuth } from "../AuthContext";
import { apiRequest } from "../api";
import type { ApiPost, ApiPostInput, ApiResponse, GlobalSearchApiResponse, PostApiResponse, PublicProfileResponse, PublicUser } from "../types";
import "../skillquest.css";

type DiscoverCard = {
  id: string;
  title: string;
  summary: string;
  topic: string;
  kind: string;
  color: string;
  symbol: string;
};

type LocalPost = {
  id: string;
  title: string;
  body: string;
  parts: string[];
  tags: string[];
  createdAt: string;
};

type LocalCollection = {
  id: string;
  name: string;
  isPublic: boolean;
  items: string[];
};

type QuestStore = {
  posts: LocalPost[];
  liked: string[];
  saved: string[];
  savedAt: Record<string, string>;
  reposted: string[];
  comments: Record<string, string[]>;
  interests: string[];
  collections: LocalCollection[];
  followed: string[];
};

const topics = ["Technology", "AI", "Science", "Space", "Psychology", "Design", "Art", "Photography", "Fashion", "Travel", "Nature", "Business", "Movies", "Entertainment", "Music", "Gaming", "Languages", "Culture", "Lifestyle", "Creativity"];

const discoveries: DiscoverCard[] = [
  { id: "systems-thinking", title: "Everything is connected", summary: "A field guide to systems thinking, feedback loops, and the invisible patterns shaping everyday life.", topic: "Psychology", kind: "FIELD NOTE · 6 MIN", color: "violet", symbol: "∞" },
  { id: "deep-ocean", title: "The ocean has a memory", summary: "How deep currents quietly move heat and nutrients around our living planet.", topic: "Science", kind: "QUICK QUEST · 4 MIN", color: "blue", symbol: "≈" },
  { id: "creative-constraints", title: "Make something with less", summary: "Why creative constraints can turn a blank page into a surprisingly useful starting point.", topic: "Creativity", kind: "IDEA THREAD · 8 MIN", color: "orange", symbol: "✳" },
  { id: "space-weather", title: "A forecast for the stars", summary: "Solar wind, magnetic fields, and the science behind the aurora.", topic: "Space", kind: "VISUAL ESSAY · 5 MIN", color: "pink", symbol: "✦" },
  { id: "living-patterns", title: "Patterns that grow", summary: "From fern spirals to city streets: nature's recurring design language.", topic: "Nature", kind: "VISUAL NOTE · 7 MIN", color: "green", symbol: "❋" },
  { id: "quiet-interface", title: "Design for a quieter web", summary: "Small interface choices that give people more focus and a little more room to think.", topic: "Design", kind: "DESIGN NOTE · 5 MIN", color: "cyan", symbol: "◌" },
  { id: "tiny-machines", title: "The tiny machines inside you", summary: "A tour of the molecular motors that keep your cells moving.", topic: "Science", kind: "QUICK QUEST · 3 MIN", color: "blue", symbol: "⟲" },
  { id: "future-tools", title: "Tools that think with us", summary: "A grounded look at how people are shaping more helpful human–AI workflows.", topic: "Technology", kind: "FIELD NOTE · 9 MIN", color: "violet", symbol: "⌘" },
  { id: "small-language-models", title: "A smaller kind of intelligence", summary: "Why compact AI systems are opening up new choices for creators and researchers.", topic: "AI", kind: "FIELD NOTE · 6 MIN", color: "cyan", symbol: "⌘" },
  { id: "color-memory", title: "The colors we remember", summary: "A look at how color, context, and emotion shape visual memory.", topic: "Art", kind: "VISUAL NOTE · 5 MIN", color: "pink", symbol: "◉" },
  { id: "everyday-lens", title: "Seeing the familiar differently", summary: "Simple photographic framing exercises for noticing more in ordinary places.", topic: "Photography", kind: "CREATIVE QUEST · 4 MIN", color: "orange", symbol: "◌" },
  { id: "clothing-cycles", title: "Why trends circle back", summary: "The cultural and material patterns behind the changing life of a wardrobe.", topic: "Fashion", kind: "FIELD NOTE · 7 MIN", color: "pink", symbol: "↻" },
  { id: "slow-travel", title: "A place at walking speed", summary: "How taking the long way can change what a traveler learns from a place.", topic: "Travel", kind: "QUICK QUEST · 5 MIN", color: "green", symbol: "⌁" },
  { id: "better-decisions", title: "The hidden architecture of a choice", summary: "A practical introduction to incentives, trade-offs, and decision design.", topic: "Business", kind: "FIELD NOTE · 8 MIN", color: "blue", symbol: "◇" },
  { id: "movie-montage", title: "Meaning between the frames", summary: "How pacing and visual contrast guide attention in a short film scene.", topic: "Movies", kind: "VISUAL ESSAY · 6 MIN", color: "violet", symbol: "▣" },
  { id: "soundtrack-memory", title: "The songs that bring us back", summary: "Why music can become such a vivid cue for personal memory.", topic: "Music", kind: "QUICK QUEST · 4 MIN", color: "orange", symbol: "♫" },
  { id: "game-worlds", title: "Worlds built from rules", summary: "How game mechanics teach players to read and explore a world.", topic: "Gaming", kind: "IDEA THREAD · 6 MIN", color: "cyan", symbol: "⌖" },
  { id: "language-shapes", title: "The shape of an untranslatable word", summary: "What language-specific expressions reveal about attention and culture.", topic: "Languages", kind: "FIELD NOTE · 5 MIN", color: "pink", symbol: "文" },
  { id: "rituals-everywhere", title: "Small rituals, shared meaning", summary: "A gentle look at the routines people use to mark belonging and change.", topic: "Culture", kind: "VISUAL NOTE · 7 MIN", color: "green", symbol: "◎" },
  { id: "rest-is-skill", title: "Rest is a practice", summary: "How small shifts in daily rhythms can make room for more intentional rest.", topic: "Lifestyle", kind: "QUICK QUEST · 3 MIN", color: "blue", symbol: "☾" },
  { id: "stories-and-society", title: "The stories a screen can tell", summary: "How entertainment reflects the questions people are asking right now.", topic: "Entertainment", kind: "FIELD NOTE · 6 MIN", color: "violet", symbol: "✦" },
];

const navInfo: Record<string, { title: string; kicker: string }> = {
  "/dashboard": { title: "Home", kicker: "A little wonder, every day." },
  "/explore": { title: "Explore", kicker: "Follow the thread of your curiosity." },
  "/mix": { title: "My Mix", kicker: "A signal shaped by what you love." },
  "/collections": { title: "Collections", kicker: "Keep the ideas worth coming back to." },
  "/companion": { title: "AI Companion", kicker: "A thoughtful guide for your next question." },
  "/create": { title: "Create", kicker: "Turn a spark into something shareable." },
  "/profile": { title: "Profile", kicker: "Your evolving map of curiosity." },
  "/messages": { title: "Messages", kicker: "A clear view of what is available." },
  "/search": { title: "Search", kicker: "People, public posts, and hashtags." },
};

const emptyStore = (): QuestStore => ({
  posts: [],
  liked: [],
  saved: [],
  savedAt: {},
  reposted: [],
  comments: {},
  interests: [],
  collections: [],
  followed: [],
});

export default function SkillQuestPage() {
  const { user, token, updateUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const publicProfileId = path.startsWith("/members/") ? path.slice("/members/".length) : "";
  const publicPostId = path.startsWith("/posts/") ? path.slice("/posts/".length) : "";
  const page = navInfo[path] ? path : publicProfileId ? "/profile" : publicPostId ? "/dashboard" : "/dashboard";
  const currentUser = user!;
  const storageKey = `skillquest:v1:${currentUser.id}`;
  const [store, setStore] = useState<QuestStore>(emptyStore);
  const [storeReady, setStoreReady] = useState(false);
  const [storageWritable, setStorageWritable] = useState(true);
  const [storageMessage, setStorageMessage] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [surprise, setSurprise] = useState<DiscoverCard | null>(null);
  const [accountRefreshing, setAccountRefreshing] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [accountRetry, setAccountRetry] = useState(0);
  const [serverPosts, setServerPosts] = useState<ApiPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState("");
  const [postsRetry, setPostsRetry] = useState(0);
  const [flashMessage, setFlashMessage] = useState("");

  useEffect(() => {
    const notice = (location.state as { notice?: unknown } | null)?.notice;
    if (typeof notice === "string") {
      setFlashMessage(notice);
      navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null });
    }
  }, [location.key, location.pathname, location.search, location.hash, location.state, navigate]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    async function loadPosts() {
      setPostsLoading(true);
      setPostsError("");
      try {
        const response = await apiRequest<PostApiResponse>("/api/posts?limit=30", {}, token);
        const data = response.data as PostApiResponse;
        if (!response.ok || !Array.isArray(data.posts)) throw new Error(data.message || "Could not load posts.");
        if (active) setServerPosts(data.posts);
      } catch (error) {
        if (active) setPostsError(error instanceof Error ? error.message : "Could not load posts.");
      } finally {
        if (active) setPostsLoading(false);
      }
    }
    void loadPosts();
    return () => { active = false; };
  }, [token, postsRetry]);

  useEffect(() => {
    if (!user || !token) return;
    const accountId = user.id;
    let active = true;
    async function refreshAccount() {
      setAccountRefreshing(true);
      setAccountError("");
      try {
        const response = await apiRequest<ApiResponse>(`/api/account/${accountId}`, {}, token);
        const data = response.data as ApiResponse;
        if (!response.ok || !data.user) throw new Error(data.message || "Could not refresh your account.");
        if (active) updateUser(data.user);
      } catch (error) {
        if (active) setAccountError(error instanceof Error ? error.message : "Could not refresh your account.");
      } finally {
        if (active) setAccountRefreshing(false);
      }
    }
    void refreshAccount();
    return () => { active = false; };
  }, [user?.id, token, accountRetry]);

  useEffect(() => {
    try {
      const value = localStorage.getItem(storageKey);
      if (value) {
        const parsed: unknown = JSON.parse(value);
        if (!isQuestStore(parsed)) throw new Error("Saved VYORA data has an unexpected format.");
        setStore(parsed);
      }
    } catch (error) {
      setStorageMessage(error instanceof Error ? error.message : "Could not read local VYORA data.");
      setStorageWritable(false);
    } finally {
      setStoreReady(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!storeReady || !storageWritable) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(store));
      setStorageMessage("");
    } catch (error) {
      setStorageMessage(error instanceof Error ? `Could not save your local changes: ${error.message}` : "Could not save your local changes.");
      setStorageWritable(false);
    }
  }, [store, storeReady, storageKey, storageWritable]);

  useEffect(() => {
    const requestedTopic = new URLSearchParams(location.search).get("topic");
    if (page === "/explore" && requestedTopic && topics.includes(requestedTopic)) setTopicFilter(requestedTopic);
  }, [location.search, page]);

  const updateStore = (update: (previous: QuestStore) => QuestStore) => setStore(update);
  const title = publicPostId ? "Post" : navInfo[page].title;

  async function deletePost(id: string) {
    if (!token) throw new Error("Your session is unavailable. Sign in again.");
    const response = await apiRequest<ApiResponse>(`/api/posts/${encodeURIComponent(id)}`, { method: "DELETE" }, token);
    const data = response.data as ApiResponse;
    if (!response.ok) throw new Error(data.message || "The post could not be deleted.");
    setServerPosts((previous) => previous.filter((post) => post.id !== id));
  }

  const pageContent: Record<string, ReactNode> = {
    "/dashboard": <HomePage store={store} user={currentUser} token={token} posts={serverPosts} postsLoading={postsLoading} postsError={postsError} onRetryPosts={() => setPostsRetry((value) => value + 1)} onVote={(post) => setServerPosts((previous) => previous.map((item) => item.id === post.id ? post : item))} onDeletePost={deletePost} onUpdate={updateStore} onSurprise={() => setSurprise(randomDiscovery(currentUser.interests))} />,
    "/explore": <ExplorePage store={store} storeReady={storeReady} search={search} setSearch={setSearch} topicFilter={topicFilter} setTopicFilter={setTopicFilter} interests={[...new Set([...(currentUser.interests || []), ...store.interests])]} onUpdate={updateStore} />,
    "/mix": <MixPage store={store} user={currentUser} token={token} updateUser={updateUser} onUpdate={updateStore} onSurprise={() => setSurprise(randomDiscovery([...new Set([...(currentUser.interests || []), ...store.interests])]))} />,
    "/collections": <CollectionsPage store={store} onUpdate={updateStore} />,
    "/companion": <CompanionPage />,
    "/create": <CreatePage user={currentUser} token={token} onPublish={(post) => setServerPosts((previous) => [post, ...previous])} />,
    "/profile": <ProfilePage store={store} user={currentUser} token={token} posts={serverPosts} onUpdate={updateStore} updateUser={updateUser} />,
    "/messages": <MessagesPage />,
    "/search": <SearchResultsPage query={new URLSearchParams(location.search).get("q") || ""} token={token} />,
  };

  return (
    <AppShell title={title}>
      {publicPostId
        ? <div className="skill-page-intro post-page-intro"><div><p className="skill-eyebrow">VYORA <span>·</span> SHARED DISCOVERY</p><h1>Post</h1></div><Link className="skill-button skill-button-outline" to="/dashboard">Back to Home</Link></div>
        : <div className="skill-page-intro">
          <div><p className="skill-eyebrow">{title.toUpperCase()} <span>·</span> {navInfo[page].kicker}</p><h1>{page === "/dashboard" ? <>Curiosity looks good<br className="desktop-break" /> on you{currentUser.name ? `, ${firstName(currentUser.name)}` : ""}.</> : title}</h1></div>
          {page === "/dashboard" && <Link className="skill-button skill-button-primary" to="/create"><Plus size={17} /> Share a discovery</Link>}
        </div>}
      {flashMessage && <div className="success-alert" role="status"><span>{flashMessage}</span><button type="button" aria-label="Dismiss message" onClick={() => setFlashMessage("")}><X size={15} /></button></div>}
      {storageMessage && <div className="storage-alert" role="status">{storageMessage}</div>}
      {accountRefreshing && <p className="account-sync">Refreshing your account details…</p>}
      {accountError && <div className="storage-alert" role="alert">Account refresh failed: {accountError}<button className="account-retry" type="button" onClick={() => setAccountRetry((value) => value + 1)}>Try again</button></div>}
      {publicPostId
        ? <PostDetailPage id={publicPostId} token={token} currentUserId={currentUser.id} onVote={(post) => setServerPosts((previous) => previous.map((item) => item.id === post.id ? post : item))} onDelete={async (id) => { await deletePost(id); setFlashMessage("Post deleted."); navigate("/dashboard"); }} />
        : publicProfileId ? <PublicProfilePage id={publicProfileId} token={token} /> : pageContent[page]}
      {surprise && <SurpriseModal card={surprise} onClose={() => setSurprise(null)} onSave={() => { updateStore((previous) => toggleSaved(previous, surprise.id)); setSurprise(null); }} />}
    </AppShell>
  );
}

function HomePage({ store, user, token, posts, postsLoading, postsError, onRetryPosts, onVote, onDeletePost, onUpdate, onSurprise }: {
  store: QuestStore;
  user: PublicUser;
  token: string | null;
  posts: ApiPost[];
  postsLoading: boolean;
  postsError: string;
  onRetryPosts: () => void;
  onVote: (post: ApiPost) => void;
  onDeletePost: (id: string) => Promise<void>;
  onUpdate: (update: (previous: QuestStore) => QuestStore) => void;
  onSurprise: () => void;
}) {
  const [filter, setFilter] = useState<"For you" | "Following">("For you");
  const followingEditorial = store.followed.includes("skillquest-desk");
  const feedEmpty = filter === "Following" && !followingEditorial;

  return (
    <div className="skill-home-grid">
      <div className="feed-column">
        <section className="questcast-banner">
          <div className="questcast-mark"><Radio size={20} /></div>
          <div><span className="mini-label">QUESTCAST · YOUR DAILY SPARK</span><h2>One more thing to wonder about.</h2><p>Small discoveries, thoughtfully collected. Find your next thread to follow.</p></div>
          <Link to="/mix" className="questcast-link" aria-label="Open My Mix"><ArrowRight size={20} /></Link>
        </section>
        <div className="feed-heading"><div className="feed-tabs" role="tablist" aria-label="Feed filter">{(["For you", "Following"] as const).map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div><span className="feed-label">EDITORIAL DISCOVERIES</span></div>
        {feedEmpty ? (
          <div className="skill-empty"><div className="empty-orbit"><Orbit /></div><h3>Your following feed is just getting started.</h3><p>Creator following will connect to your account when the social API is available.</p><Link className="text-link" to="/explore">Explore topics <ArrowRight size={15} /></Link></div>
        ) : (
          <>
            {postsLoading && <FeedSkeleton />}
            {postsError && <div className="storage-alert" role="alert">Feed unavailable: {postsError}<button className="account-retry" type="button" onClick={onRetryPosts}>Try again</button></div>}
            {posts.map((post) => <PersistentPostCard key={post.id} post={post} token={token} currentUserId={user.id} onVote={onVote} onDelete={onDeletePost} />)}
            {filter === "For you" && store.posts.map((post) => <LocalPostCard key={post.id} post={post} user={user} store={store} onUpdate={onUpdate} />)}
            {!postsLoading && !postsError && !posts.length && !store.posts.length && <div className="skill-empty"><div className="empty-orbit"><Sparkles /></div><h3>Your feed is ready for its first post.</h3><p>Share a discovery, or explore a topic to find something worth saving.</p><Link className="skill-button skill-button-primary" to="/create"><Plus size={15} /> Create a post</Link></div>}
            {rankDiscoveries([...new Set([...(user.interests || []), ...store.interests])]).slice(0, 4).map((card) => <DiscoveryPost key={card.id} card={card} store={store} onUpdate={onUpdate} />)}
          </>
        )}
      </div>
      <aside className="home-rail">
        <section className="rail-card surprise-card">
          <span className="mini-label">A DETOUR, PERHAPS?</span><h3>Let curiosity choose.</h3><p>Take a turn toward a topic you didn't expect.</p>
          <button className="skill-button skill-button-outline full-width" type="button" onClick={onSurprise}><WandSparkles size={16} /> Surprise me</button>
        </section>
        <section className="rail-card">
          <div className="rail-title-row"><div><span className="mini-label">THE CURRENT</span><h3>Topics in orbit</h3></div><Link to="/explore" aria-label="Explore all topics"><ArrowRight size={17} /></Link></div>
          <div className="trending-list">{topics.slice(0, 5).map((topic, index) => <Link key={topic} to="/explore" className="trend-link"><span className="trend-number">0{index + 1}</span><span>{topic}</span><ArrowDownRight size={14} /></Link>)}</div>
        </section>
        <section className="rail-card creator-placeholder">
          <span className="mini-label">CREATORS</span><h3>Find your people.</h3><p>Creator discovery and following will light up when the social API is connected.</p><Link className="text-link" to="/explore">Browse discoveries <ArrowRight size={15} /></Link>
        </section>
        <p className="local-footnote"><span /> Your posts and reactions are saved only in this browser.</p>
      </aside>
    </div>
  );
}

function DiscoveryPost({ card, store, onUpdate }: { card: DiscoverCard; store: QuestStore; onUpdate: (update: (previous: QuestStore) => QuestStore) => void }) {
  const following = store.followed.includes("skillquest-desk");
  return (
    <article className="feed-post">
      <div className="post-avatar editorial-avatar"><Orbit size={17} /></div>
      <div className="post-main">
        <div className="post-byline"><strong>VYORA EDITORIAL</strong><span className="editorial-badge">STARTER DISCOVERY</span><button className="follow-desk" type="button" onClick={() => onUpdate((previous) => ({ ...previous, followed: addOrRemove(previous.followed, "skillquest-desk") }))}>{following ? "Following" : "Follow"}</button></div>
        <Link to="/explore" className="post-discovery-title">{card.title}</Link>
        <p className="post-copy">{card.summary}</p>
        <div className={`discovery-art art-${card.color}`}><span>{card.symbol}</span><div><b>{card.topic}</b><small>{card.kind}</small></div></div>
        <div className="post-tags"><Link to="/explore">#{card.topic.toLowerCase()}</Link><span>·</span><span>Editorial sample</span></div>
        <PostActions id={card.id} store={store} onUpdate={onUpdate} />
      </div>
    </article>
  );
}

function LocalPostCard({ post, user, store, onUpdate }: { post: LocalPost; user: PublicUser; store: QuestStore; onUpdate: (update: (previous: QuestStore) => QuestStore) => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <>
    <article className="feed-post">
      <div className="post-avatar user-avatar">{initials(user.name)}</div>
      <div className="post-main">
        <div className="post-byline"><strong>{user.name}</strong><span className="post-timestamp">{relativeDate(post.createdAt)}</span><button className="quiet-icon" type="button" aria-label={store.saved.includes(post.id) ? "Remove bookmark" : "Bookmark"} onClick={() => onUpdate((previous) => toggleSaved(previous, post.id))}><Bookmark size={16} /></button><button className="quiet-icon" type="button" aria-label="Delete your local post" onClick={() => setConfirmDelete(true)}><Trash2 size={15} /></button></div>
        {post.title && <h3 className="post-discovery-title">{post.title}</h3>}
        <p className="post-copy">{post.body}</p>
        {post.parts.length > 1 && <div className="thread-parts">{post.parts.slice(1).map((part, index) => <p key={`${post.id}-${index}`}>{part}</p>)}</div>}
        <div className="post-tags">{post.tags.map((tag) => <Link key={tag} to="/explore">#{tag.toLowerCase()}</Link>)}</div>
        <PostActions id={post.id} store={store} onUpdate={onUpdate} />
      </div>
    </article>
    {confirmDelete && <ConfirmDialog title="Delete this post?" description="This browser-only post and its local reactions will be removed." confirmLabel="Delete post" onCancel={() => setConfirmDelete(false)} onConfirm={() => {
      onUpdate((previous) => {
        const savedAt = { ...previous.savedAt };
        delete savedAt[post.id];
        const comments = { ...previous.comments };
        delete comments[post.id];
        return {
          ...previous,
          posts: previous.posts.filter((item) => item.id !== post.id),
          liked: previous.liked.filter((id) => id !== post.id),
          saved: previous.saved.filter((id) => id !== post.id),
          savedAt,
          reposted: previous.reposted.filter((id) => id !== post.id),
          comments,
          collections: previous.collections.map((collection) => ({ ...collection, items: collection.items.filter((id) => id !== post.id) })),
        };
      });
      setConfirmDelete(false);
    }} />}
    </>
  );
}

function PersistentPostCard({ post, token, currentUserId, onVote, onDelete }: { post: ApiPost; token: string | null; currentUserId: string; onVote: (post: ApiPost) => void; onDelete: (id: string) => Promise<void> }) {
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { token: authToken } = useAuth();

  async function castVote(optionIndex: number) {
    if (!token || !post.poll || post.poll.userVote !== null || post.poll.isExpired || voting) return;
    setVoting(true);
    setError("");
    try {
      const response = await apiRequest<PostApiResponse>(`/api/posts/${post.id}/poll-votes`, {
        method: "POST",
        body: JSON.stringify({ optionIndex }),
      }, token || authToken);
      const data = response.data as PostApiResponse;
      if (!response.ok || !data.post) {
        if (response.status === 409) {
          const refreshed = await apiRequest<PostApiResponse>(`/api/posts/${post.id}`, {}, token || authToken);
          const refreshedData = refreshed.data as PostApiResponse;
          if (refreshed.ok && refreshedData.post) onVote(refreshedData.post);
          setError("Your vote is already recorded. Refresh to see the latest results.");
          return;
        }
        throw new Error(data.message || "Your vote could not be recorded.");
      }
      onVote(data.post);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your vote could not be recorded.");
    } finally {
      setVoting(false);
    }
  }

  async function copyPostLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`);
      setShareMessage("Post link copied.");
    } catch {
      setShareMessage("Could not copy the post link. Check clipboard permissions.");
    }
  }

  async function confirmPostDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await onDelete(post.id);
      setConfirmDelete(false);
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : "The post could not be deleted.");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
    <article className="feed-post persistent-post">
      <div className="post-avatar user-avatar">{initials(post.author.name)}</div>
      <div className="post-main">
        <div className="post-byline"><Link className="post-author-link" to={`/members/${post.author.id}`}><strong>{post.author.name}</strong></Link><span className="post-timestamp">{relativeDate(post.createdAt)}</span>{post.visibility === "private" && <span className="editorial-badge">PRIVATE</span>}</div>
        {post.title && <h3 className="post-discovery-title">{post.title}</h3>}
        <p className="post-copy">{post.content}</p>
        {post.tags.length > 0 && <div className="post-tags">{post.tags.map((tag) => <Link key={tag} to={`/explore?topic=${encodeURIComponent(tag)}`}>#{tag}</Link>)}</div>}
        {post.poll && <section className="poll-card" aria-label={`Poll: ${post.poll.question}`}>
          <h3>{post.poll.question}</h3>
          <div className="poll-options">
            {post.poll.options.map((option, index) => {
              const percent = post.poll!.totalVotes ? Math.round(option.votes / post.poll!.totalVotes * 100) : 0;
              return <button
                type="button"
                key={`${post.id}-${index}`}
                className={`poll-option ${post.poll!.userVote === index ? "voted" : ""}`}
                onClick={() => castVote(index)}
                disabled={voting || post.poll!.isExpired || post.poll!.userVote !== null}
                aria-pressed={post.poll!.userVote === index}
              >
                <span className="poll-option-progress" style={{ width: `${percent}%` }} />
                <span className="poll-option-label">{option.text}</span>
                <span className="poll-option-count">{percent}% · {option.votes}</span>
              </button>;
            })}
          </div>
          <div className="poll-meta"><span>{post.poll.totalVotes} {post.poll.totalVotes === 1 ? "vote" : "votes"}</span><span>{post.poll.isExpired ? "Poll ended" : `Ends ${new Date(post.poll.endsAt).toLocaleDateString()}`}</span></div>
          {error && <p className="create-error" role="alert">{error}</p>}
        </section>}
        <div className="post-actions">
          {post.visibility === "public" && <button type="button" onClick={() => void copyPostLink()}><Copy size={15} />Copy link</button>}
          {post.author.id === currentUserId && <button type="button" onClick={() => { setDeleteError(""); setConfirmDelete(true); }}><Trash2 size={15} />Delete post</button>}
        </div>
        {shareMessage && <p className="post-action-message" role="status">{shareMessage}</p>}
        {deleteError && <p className="create-error" role="alert">{deleteError}</p>}
      </div>
    </article>
    {confirmDelete && <ConfirmDialog title="Delete this post?" description="This will permanently remove the post and its poll votes." confirmLabel={deleting ? "Deleting…" : "Delete post"} busy={deleting} onCancel={() => setConfirmDelete(false)} onConfirm={() => void confirmPostDelete()} />}
    </>
  );
}

function PostActions({ id, store, onUpdate }: { id: string; store: QuestStore; onUpdate: (update: (previous: QuestStore) => QuestStore) => void }) {
  const [commentOpen, setCommentOpen] = useState(false);
  const [comment, setComment] = useState("");
  function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = comment.trim();
    if (!text) return;
    onUpdate((previous) => ({ ...previous, comments: { ...previous.comments, [id]: [...(previous.comments[id] || []), text] } }));
    setComment("");
  }
  return (
    <>
      <div className="post-actions">
        <button className={store.liked.includes(id) ? "selected" : ""} aria-pressed={store.liked.includes(id)} onClick={() => onUpdate((previous) => ({ ...previous, liked: addOrRemove(previous.liked, id) }))}><Heart size={16} />Like</button>
        <button className={commentOpen ? "selected" : ""} onClick={() => setCommentOpen(!commentOpen)}><MessageCircle size={16} />Comment {store.comments[id]?.length ? `· ${store.comments[id].length}` : ""}</button>
        <button className={store.reposted.includes(id) ? "selected" : ""} aria-pressed={store.reposted.includes(id)} onClick={() => onUpdate((previous) => ({ ...previous, reposted: addOrRemove(previous.reposted, id) }))}><Repeat2 size={16} />Repost</button>
        <button className={store.saved.includes(id) ? "selected" : ""} aria-label={store.saved.includes(id) ? "Remove bookmark" : "Bookmark"} aria-pressed={store.saved.includes(id)} onClick={() => onUpdate((previous) => toggleSaved(previous, id))}><Bookmark size={16} /></button>
      </div>
      {commentOpen && <div className="comments-area">
        {(store.comments[id] || []).map((text, index) => <p className="local-comment" key={`${id}-${index}`}>{text}</p>)}
        <form className="comment-form" onSubmit={addComment}><input aria-label="Write a comment" placeholder="Add a thought..." value={comment} onChange={(event) => setComment(event.target.value)} /><button type="submit" aria-label="Post comment"><Send size={15} /></button></form>
        <span className="local-only-label">Comments are saved in this browser</span>
      </div>}
    </>
  );
}

function ExplorePage({ store, storeReady, search, setSearch, topicFilter, setTopicFilter, interests, onUpdate }: {
  store: QuestStore;
  storeReady: boolean;
  search: string;
  setSearch: (value: string) => void;
  topicFilter: string;
  setTopicFilter: (value: string) => void;
  interests: string[];
  onUpdate: (update: (previous: QuestStore) => QuestStore) => void;
}) {
  const filtered = rankDiscoveries(interests).filter((card) => (topicFilter === "All" || card.topic === topicFilter)
    && `${card.title} ${card.summary} ${card.topic}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <section className="explore-toolbar">
        <label className="explore-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ideas, topics, or a rabbit hole..." /><kbd>⌘ K</kbd></label>
        <p>Editorial starter discoveries are ranked using your selected interests. Search and topic filters work locally.</p>
      </section>
      <div className="topic-filters" aria-label="Filter by topic">{["All", ...topics].map((topic) => <button key={topic} className={topicFilter === topic ? "active" : ""} onClick={() => setTopicFilter(topic)}>{topic}</button>)}</div>
      {!storeReady ? <ExploreSkeleton />
        : filtered.length ? <div className="discovery-grid">{filtered.map((card, index) => <DiscoveryTile key={card.id} card={card} tall={index % 4 === 0} saved={store.saved.includes(card.id)} onSave={() => onUpdate((previous) => toggleSaved(previous, card.id))} />)}</div>
        : <div className="skill-empty"><div className="empty-orbit"><Search /></div><h3>No discoveries in this orbit.</h3><p>Try a different search or topic.</p><button className="text-link" onClick={() => { setSearch(""); setTopicFilter("All"); }}>Clear filters <X size={15} /></button></div>}
    </>
  );
}

function DiscoveryTile({ card, tall, saved, onSave }: { card: DiscoverCard; tall: boolean; saved: boolean; onSave: () => void }) {
  return (
    <article className={`discovery-tile ${tall ? "tall" : ""}`}>
      <div className={`tile-art art-${card.color}`}><span>{card.symbol}</span><small>{card.kind}</small><button aria-label={saved ? "Remove bookmark" : "Save discovery"} className={`tile-save ${saved ? "saved" : ""}`} onClick={onSave}><Bookmark size={16} fill={saved ? "currentColor" : "none"} /></button></div>
      <div className="tile-copy"><div className="tile-topic">{card.topic} <span>·</span> VYORA EDITORIAL</div><h3>{card.title}</h3><p>{card.summary}</p><span className="editorial-caption">EDITORIAL SAMPLE</span></div>
    </article>
  );
}

function MixPage({ store, user, token, updateUser, onUpdate, onSurprise }: {
  store: QuestStore;
  user: PublicUser;
  token: string | null;
  updateUser: (user: PublicUser) => void;
  onUpdate: (update: (previous: QuestStore) => QuestStore) => void;
  onSurprise: () => void;
}) {
  const [savingInterest, setSavingInterest] = useState(false);
  const [interestError, setInterestError] = useState("");
  const selected = [...new Set([...(user.interests || []), ...store.interests])];
  const picks = rankDiscoveries(selected).filter((card) => !selected.length || selected.includes(card.topic));
  async function toggleInterest(topic: string) {
    if (!token || savingInterest) return;
    const next = addOrRemove(selected, topic);
    if (next.length > 12) {
      setInterestError("Choose up to 12 interests.");
      return;
    }
    setSavingInterest(true);
    setInterestError("");
    try {
      const response = await apiRequest<ApiResponse>("/api/me/interests", {
        method: "PUT",
        body: JSON.stringify({ interests: next }),
      }, token);
      const data = response.data as ApiResponse;
      if (!response.ok || !data.user) throw new Error(data.message || "Could not save your interests.");
      updateUser(data.user);
      onUpdate((previous) => ({ ...previous, interests: next }));
    } catch (caught) {
      setInterestError(caught instanceof Error ? caught.message : "Could not save your interests.");
    } finally {
      setSavingInterest(false);
    }
  }
  return (
    <>
      <section className="mix-hero">
        <div><span className="mini-label">YOUR PERSONAL SIGNAL</span><h2>A mix that moves<br />with your curiosity.</h2><p>Your selected interests guide this editorial starter queue. Recommendations are not AI-generated or activity-ranked yet.</p></div>
        <div className="mix-orbit"><Orbit size={67} strokeWidth={1} /><Sparkles className="orbit-sparkle" size={20} /></div>
      </section>
      <section className="interest-panel">
        <div className="section-head"><div><span className="mini-label">INTEREST DNA</span><h2>What has your attention?</h2></div><span className="local-only-label">{selected.length}/12 · ACCOUNT-SYNCED</span></div>
        <div className="interest-chips">{topics.map((topic, index) => <button key={topic} disabled={savingInterest} className={`interest-chip ${selected.includes(topic) ? "selected" : ""}`} onClick={() => void toggleInterest(topic)}><span className={`interest-dot dot-${index % 5}`} />{topic}{selected.includes(topic) && <Check size={14} />}</button>)}</div>
        {interestError && <p className="create-error" role="alert">{interestError}</p>}
      </section>
      <div className="section-head mix-section-head"><div><span className="mini-label">QUESTCAST</span><h2>Your discovery queue <span className="count-pill">{picks.length}</span></h2></div><button className="skill-button skill-button-outline" onClick={onSurprise}><WandSparkles size={16} /> Surprise me</button></div>
      {picks.length ? <div className="mix-list">{picks.map((card, index) => <article className="mix-item" key={card.id}><span className="mix-index">{String(index + 1).padStart(2, "0")}</span><div className={`mix-thumb art-${card.color}`}>{card.symbol}</div><div className="mix-copy"><span>{card.topic} <span>·</span> {card.kind}</span><h3>{card.title}</h3><p>{card.summary}</p></div><Link to="/explore" className="mix-open" aria-label={`Explore ${card.title}`}><ArrowRight size={18} /></Link></article>)}</div>
        : <div className="skill-empty"><h3>Your mix is ready for a new signal.</h3><p>Select one or more interests above to shape your daily discoveries.</p></div>}
      <MusicDiscoveryPage />
    </>
  );
}

function CollectionsPage({ store, onUpdate }: { store: QuestStore; onUpdate: (update: (previous: QuestStore) => QuestStore) => void }) {
  const [name, setName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<LocalCollection | null>(null);
  const savedItems = store.saved.map((id) => getSavedItem(id, store)).filter((item): item is SavedItem => item !== null);
  function createCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = name.trim();
    if (!title) return;
    onUpdate((previous) => ({ ...previous, collections: [...previous.collections, { id: newId(), name: title, isPublic: false, items: [] }] }));
    setName("");
  }
  return (
    <>
      <section className="collection-intro"><div><span className="mini-label">YOUR LIBRARY</span><h2>Ideas worth keeping.</h2><p>Bookmarks and collections are private to your browser for now.</p></div><span className="collection-total"><Bookmark size={17} />{store.saved.length} saved</span></section>
      <form className="new-collection-form" onSubmit={createCollection}><Layers3 size={18} /><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name a new collection..." aria-label="New collection name" /><button className="skill-button skill-button-primary" type="submit" disabled={!name.trim()}><Plus size={16} />Create collection</button></form>
      <div className="collection-grid">
        <article className="collection-card saved-collection"><div className="collection-art"><Bookmark size={24} /><span>{store.saved.length.toString().padStart(2, "0")}</span></div><div><span className="mini-label">PRIVATE · DEFAULT</span><h3>Saved discoveries</h3><p>{store.saved.length} saved items</p></div></article>
        {store.collections.map((collection) => <article className="collection-card" key={collection.id}><div className={`collection-art collection-art-${store.collections.indexOf(collection) % 4}`}><Layers3 size={24} /><button aria-label={`Make ${collection.name} ${collection.isPublic ? "private" : "public"}`} title="Visibility is stored locally; public sharing is not connected" onClick={() => onUpdate((previous) => ({ ...previous, collections: previous.collections.map((item) => item.id === collection.id ? { ...item, isPublic: !item.isPublic } : item) }))}>{collection.isPublic ? <Orbit size={16} /> : <Copy size={16} />}</button></div><div><span className="mini-label">{collection.isPublic ? "PUBLIC · LOCAL PREVIEW" : "PRIVATE"}</span><h3>{collection.name}</h3><p>{collection.items.length} saved items · browser only</p>{collection.items.map((id) => getSavedItem(id, store)).filter((item): item is SavedItem => item !== null).map((item) => <span className="collection-item-name" key={item.id}>{item.title}</span>)}<button className="collection-delete" type="button" onClick={() => setDeleteTarget(collection)}><Trash2 size={14} />Delete collection</button></div></article>)}
      </div>
      {!store.collections.length && <div className="skill-empty collection-empty"><div className="empty-orbit"><Layers3 /></div><h3>Your collections start with a name.</h3><p>Create a collection above, then save discoveries into it as you explore.</p></div>}
      <section className="saved-discoveries"><div className="section-head"><div><span className="mini-label">BOOKMARKS</span><h2>Saved discoveries</h2></div></div>
        {savedItems.length ? <div className="saved-list">{savedItems.map((item) => <div className="saved-row" key={item.id}><div className={`saved-icon art-${item.color}`}>{item.symbol}</div><div><strong>{item.title}</strong><span>{item.topic} · {item.source}</span></div>{store.collections.length > 0 && <select className="collection-assignment" aria-label={`Add ${item.title} to a collection`} defaultValue="" onChange={(event) => { const collectionId = event.target.value; if (collectionId) onUpdate((previous) => ({ ...previous, collections: previous.collections.map((collection) => collection.id === collectionId ? { ...collection, items: addOrRemove(collection.items, item.id) } : collection) })); event.target.value = ""; }}><option value="">Add to…</option>{store.collections.map((collection) => <option value={collection.id} key={collection.id}>{collection.name}</option>)}</select>}<button className="quiet-icon" aria-label={`Remove ${item.title} from bookmarks`} onClick={() => onUpdate((previous) => { const next = toggleSaved(previous, item.id); return { ...next, collections: next.collections.map((collection) => ({ ...collection, items: collection.items.filter((savedId) => savedId !== item.id) })) }; })}><X size={17} /></button></div>)}</div>
          : <p className="inline-empty">No saved discoveries yet. Bookmark something in Explore or Home to keep it here.</p>}
      </section>
      {deleteTarget && <ConfirmDialog title={`Delete “${deleteTarget.name}”?`} description="This removes the collection and its organization from this browser. Saved discoveries remain bookmarked." confirmLabel="Delete collection" onCancel={() => setDeleteTarget(null)} onConfirm={() => {
        onUpdate((previous) => ({ ...previous, collections: previous.collections.filter((item) => item.id !== deleteTarget.id) }));
        setDeleteTarget(null);
      }} />}
    </>
  );
}

function CompanionPage() {
  return (
    <section className="companion-layout">
      <div className="companion-main">
        <div className="companion-mark"><Orbit size={30} /></div>
        <span className="mini-label">YOUR AI COMPANION</span>
        <h2>Good questions<br />open new worlds.</h2>
        <p>Explore a topic, untangle a tricky idea, or find a new path through something you love.</p>
        <div className="companion-ideas"><span>Try asking about</span><div><span>Why do we dream?</span><span>How does a forest communicate?</span><span>Where does creativity come from?</span></div></div>
      </div>
      <div className="companion-status"><div className="status-icon"><Orbit size={19} /></div><span className="mini-label">INTEGRATION STATUS</span><h3>Your companion is waiting for its guide.</h3><p>No AI provider or authenticated chat endpoint is configured in this project. Questions are not sent or answered yet.</p><div className="integration-check"><span>01</span><div><strong>Choose an AI provider</strong><small>For example, an approved hosted model.</small></div></div><div className="integration-check"><span>02</span><div><strong>Add a protected chat API</strong><small>Keep provider credentials on the server.</small></div></div><div className="integration-check"><span>03</span><div><strong>Connect this interface</strong><small>Use the logged-in user for personalization.</small></div></div><div className="companion-disabled"><input aria-label="AI chat is not connected" placeholder="Chat will be available after integration..." disabled /><button disabled aria-label="Send message"><Send size={17} /></button></div></div>
    </section>
  );
}

function CreatePage({ user, token, onPublish }: { user: PublicUser; token: string | null; onPublish: (post: ApiPost) => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"Post" | "Thread">("Post");
  const [title, setTitle] = useState("");
  const [parts, setParts] = useState([""]);
  const [tagText, setTagText] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollLifetimeDays, setPollLifetimeDays] = useState(3);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const draftParts = mode === "Thread" ? parts : parts.slice(0, 1);
  const body = draftParts.filter(Boolean).join("\n\n");
  const enteredTags = tagText.split(",").map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean);
  const tags = enteredTags.slice(0, 5);
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("Your session is unavailable. Sign in again to publish.");
      return;
    }
    const publishedParts = draftParts.map((part) => part.trim()).filter(Boolean);
    if (!publishedParts.length || body.length > 2800 || title.trim().length > 120 || enteredTags.length > 5) {
      setError("Add a thought and check the title, 2,800-character post limit, and five-tag limit.");
      return;
    }
    const options = pollOptions.map((option) => option.trim());
    if (pollEnabled && (!pollQuestion.trim() || pollQuestion.trim().length > 180 || options.length < 2
      || options.length > 6 || options.some((option) => !option || option.length > 80)
      || new Set(options.map((option) => option.toLocaleLowerCase())).size !== options.length)) {
      setError("Polls need a question and two to six unique options (80 characters or fewer each).");
      return;
    }
    setPublishing(true);
    setError("");
    try {
      const input: ApiPostInput = {
        title: title.trim(),
        content: publishedParts.join("\n\n"),
        tags,
        visibility,
        ...(pollEnabled ? {
          poll: {
            question: pollQuestion.trim(),
            options,
            endsAt: new Date(Date.now() + pollLifetimeDays * 24 * 60 * 60 * 1000).toISOString(),
          },
        } : {}),
      };
      const response = await apiRequest<PostApiResponse>("/api/posts", {
        method: "POST",
        body: JSON.stringify(input),
      }, token);
      const data = response.data as PostApiResponse;
      if (!response.ok || !data.post) throw new Error(data.message || "Could not publish your post.");
      onPublish(data.post);
      navigate("/dashboard", { state: { notice: "Your post was published successfully." } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not publish your post.");
    } finally {
      setPublishing(false);
    }
  }
  return (
    <div className="create-layout">
      <form className="create-composer" onSubmit={publish}>
        <div className="composer-head"><div><span className="mini-label">THE MAKER'S DESK</span><h2>Share a spark.</h2></div><button type="button" className="mode-select" onClick={() => setMode(mode === "Post" ? "Thread" : "Post")}><span>{mode}</span><ChevronDown size={15} /></button></div>
        <div className="composer-user"><div className="post-avatar user-avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>Publishing to your VYORA feed</span></div></div>
        <label className="composer-label">TITLE <span>OPTIONAL</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your idea a title..." maxLength={120} /></label>
        {parts.map((part, index) => <label className="composer-label" key={index}>{mode === "Thread" ? `PART ${index + 1}` : "YOUR THOUGHT"}<textarea value={part} onChange={(event) => setParts((previous) => previous.map((item, partIndex) => partIndex === index ? event.target.value : item))} placeholder={index === 0 ? "What caught your attention? Share a discovery, idea, or question..." : "Continue the thread..."} maxLength={1200} required={index === 0} rows={index === 0 ? 6 : 4} />{mode === "Thread" && <span className="character-count">{part.length}/1200</span>}</label>)}
        {mode === "Thread" && <button type="button" className="add-part" onClick={() => setParts((previous) => [...previous, ""])}><Plus size={15} />Add another part</button>}
        <label className="composer-label">TOPIC TAGS <span>UP TO 5 · COMMA SEPARATED</span><input value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="e.g. design, science, creativity" /></label>
        <label className="composer-label">VISIBILITY<select value={visibility} onChange={(event) => setVisibility(event.target.value as "public" | "private")}><option value="public">Public</option><option value="private">Private · only you</option></select></label>
        <section className="poll-composer">
          <label className="poll-enable"><input type="checkbox" checked={pollEnabled} onChange={(event) => setPollEnabled(event.target.checked)} /> Add a poll</label>
          {pollEnabled && <>
            <label className="composer-label">POLL QUESTION<input value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value)} maxLength={180} placeholder="What would you like to ask?" /></label>
            {pollOptions.map((option, index) => <label className="composer-label" key={index}>OPTION {index + 1}<div className="poll-option-input"><input value={option} maxLength={80} onChange={(event) => setPollOptions((previous) => previous.map((item, optionIndex) => optionIndex === index ? event.target.value : item))} placeholder={`Choice ${index + 1}`} />{index > 1 && <button className="quiet-icon" type="button" aria-label={`Remove option ${index + 1}`} onClick={() => setPollOptions((previous) => previous.filter((_item, optionIndex) => optionIndex !== index))}><X size={15} /></button>}</div></label>)}
            {pollOptions.length < 6 && <button type="button" className="add-part" onClick={() => setPollOptions((previous) => [...previous, ""])}><Plus size={15} />Add poll option</button>}
            <label className="composer-label">POLL DURATION<select value={pollLifetimeDays} onChange={(event) => setPollLifetimeDays(Number(event.target.value))}><option value={1}>1 day</option><option value={3}>3 days</option><option value={7}>7 days</option></select></label>
          </>}
        </section>
        <div className="media-unavailable"><Plus size={17} /><div><strong>Images and video uploads aren't connected yet.</strong><span>This project has no media upload API or storage configured.</span></div></div>
        {error && <p className="create-error" role="alert">{error}</p>}
        <div className="composer-footer"><span>{body.length}/2,800 characters · saved to VYORA</span><div><button className="skill-button skill-button-outline" type="button" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button><button className="skill-button skill-button-primary" type="submit" disabled={publishing}><Send size={15} />{publishing ? "Publishing…" : "Publish"}</button></div></div>
      </form>
      {preview && <section className="preview-panel"><span className="mini-label">PREVIEW · {visibility.toUpperCase()}</span><h3>{title || "Your discovery"}</h3><p>{body || "Your thought will appear here."}</p>{tags.length > 0 && <div className="post-tags">{tags.map((tag) => <span key={tag}>#{tag.toLowerCase()}</span>)}</div>}{pollEnabled && <div className="preview-poll"><strong>{pollQuestion || "Your poll question"}</strong>{pollOptions.map((option, index) => <span key={index}>{option || `Choice ${index + 1}`}</span>)}</div>}</section>}
    </div>
  );
}

function ProfilePage({ store, user, token, posts, onUpdate, updateUser }: {
  store: QuestStore;
  user: PublicUser;
  token: string | null;
  posts: ApiPost[];
  onUpdate: (update: (previous: QuestStore) => QuestStore) => void;
  updateUser: (user: PublicUser) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [profileInterests, setProfileInterests] = useState<string[]>(() => [...new Set([...(user.interests || []), ...store.interests])]);
  const [savingInterests, setSavingInterests] = useState(false);
  const [interestsMessage, setInterestsMessage] = useState("");
  const [profileVisibility, setProfileVisibility] = useState<"public" | "private">(user.profileVisibility || "public");
  const [showMusicStatus, setShowMusicStatus] = useState(user.showMusicStatus === true);
  const [musicStatus, setMusicStatus] = useState(user.musicStatus || "");
  const [moodStatus, setMoodStatus] = useState(user.moodStatus || "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  useEffect(() => {
    setProfileInterests([...new Set([...(user.interests || []), ...store.interests])]);
    setProfileVisibility(user.profileVisibility || "public");
    setShowMusicStatus(user.showMusicStatus === true);
    setMusicStatus(user.musicStatus || "");
    setMoodStatus(user.moodStatus || "");
  }, [user.interests, user.profileVisibility, user.showMusicStatus, user.musicStatus, user.moodStatus, store.interests]);
  const profileName = [user.firstName || firstName(user.name), user.lastName || lastName(user.name)].filter(Boolean).join(" ");
  const ownPosts = posts.filter((post) => post.author.id === user.id);
  const activity = [
    ...store.posts.map((post) => ({ id: `post:${post.id}`, date: post.createdAt, text: `Shared “${post.title || post.body.slice(0, 48)}”` })),
    ...store.saved.map((id) => {
    const item = getSavedItem(id, store);
    return item ? { id: `saved:${id}`, date: store.savedAt[id] || "", text: `Saved “${item.title}”` } : null;
    }).filter((item): item is { id: string; date: string; text: string } => item !== null),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const earned = [store.posts.length + ownPosts.length > 0 && "First signal shared", store.saved.length > 0 && "Curiosity collector", profileInterests.length >= 3 && "Wide orbit"].filter(Boolean) as string[];
  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setAccountMessage("Your session is unavailable. Sign in again to update your account.");
      return;
    }
    const form = new FormData(event.currentTarget);
    setSavingAccount(true);
    setAccountMessage("");
    try {
      const response = await apiRequest<ApiResponse>("/api/account", {
        method: "PUT",
        body: JSON.stringify({ id: user.id, ...Object.fromEntries(form.entries()) }),
      }, token);
      const data = response.data as ApiResponse;
      if (!response.ok || !data.user) throw new Error(data.message || "Could not update your account.");
      updateUser(data.user);
      setEditing(false);
    } catch (error) {
      setAccountMessage(error instanceof Error ? error.message : "Could not update your account.");
    } finally {
      setSavingAccount(false);
    }
  }
  async function saveProfileInterests(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setInterestsMessage("Your session is unavailable. Sign in again to update interests.");
      return;
    }
    setSavingInterests(true);
    setInterestsMessage("");
    try {
      const response = await apiRequest<ApiResponse>("/api/me/interests", {
        method: "PUT",
        body: JSON.stringify({ interests: profileInterests }),
      }, token);
      const data = response.data as ApiResponse;
      if (!response.ok || !data.user) throw new Error(data.message || "Could not save your interests.");
      updateUser(data.user);
      onUpdate((previous) => ({ ...previous, interests: profileInterests }));
      setInterestsMessage("Your interests are saved to your account.");
    } catch (caught) {
      setInterestsMessage(caught instanceof Error ? caught.message : "Could not save your interests.");
    } finally {
      setSavingInterests(false);
    }
  }
  async function saveProfileStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setStatusMessage("Your session is unavailable. Sign in again to update profile settings.");
      return;
    }
    setSavingStatus(true);
    setStatusMessage("");
    try {
      const response = await apiRequest<ApiResponse>("/api/me/profile-status", {
        method: "PUT",
        body: JSON.stringify({ profileVisibility, showMusicStatus, musicStatus, moodStatus }),
      }, token);
      const data = response.data as ApiResponse;
      if (!response.ok || !data.user) throw new Error(data.message || "Could not update your profile settings.");
      updateUser(data.user);
      setStatusMessage("Your profile and status privacy settings have been saved.");
    } catch (caught) {
      setStatusMessage(caught instanceof Error ? caught.message : "Could not update your profile settings.");
    } finally {
      setSavingStatus(false);
    }
  }
  function toggleProfileInterest(interest: string) {
    if (profileInterests.includes(interest)) {
      setProfileInterests((previous) => previous.filter((item) => item !== interest));
      return;
    }
    if (profileInterests.length >= 12) {
      setInterestsMessage("Choose up to 12 interests.");
      return;
    }
    setInterestsMessage("");
    setProfileInterests((previous) => [...previous, interest]);
  }
  return (
    <>
      <section className="profile-hero"><div className="profile-avatar-large">{initials(profileName)}</div><div className="profile-identity"><span className="mini-label">YOUR CURIOSITY PROFILE</span><h2>{profileName}</h2><p>{user.email}</p>{(user.moodStatus || user.musicStatus) && <small className="profile-self-reported">{user.moodStatus}{user.moodStatus && user.musicStatus ? " · " : ""}{user.musicStatus && `Listening: ${user.musicStatus}`}{user.musicStatus && <span> · self-reported</span>}</small>}</div><span className="profile-member">{user.createdAt ? `Member since ${new Date(user.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "Account profile"}</span><button className="skill-button skill-button-outline account-edit-button" type="button" onClick={() => { setEditing(true); setAccountMessage(""); }}>Account settings</button></section>
      <div className="profile-stats"><div><strong>{store.posts.length + ownPosts.length}</strong><span>Posts & threads</span></div><div><strong>{store.saved.length}</strong><span>Saved discoveries</span></div><div><strong>{profileInterests.length}</strong><span>Interest signals</span></div><div><strong>—</strong><span>Followers · API needed</span></div></div>
      <section className="profile-section profile-preferences">
        <div className="section-head"><div><span className="mini-label">INTEREST SETTINGS</span><h2>Keep your orbit current.</h2></div><span className="local-only-label">{profileInterests.length}/12 SELECTED</span></div>
        <form onSubmit={saveProfileInterests}>
          <div className="interest-chips">{topics.map((topic, index) => <button type="button" key={topic} aria-pressed={profileInterests.includes(topic)} className={`interest-chip ${profileInterests.includes(topic) ? "selected" : ""}`} onClick={() => toggleProfileInterest(topic)}><span className={`interest-dot dot-${index % 5}`} />{topic}{profileInterests.includes(topic) && <Check size={14} />}</button>)}</div>
          {interestsMessage && <p className={interestsMessage.includes("saved") ? "profile-save-message" : "create-error"} role="status">{interestsMessage}</p>}
          <button className="skill-button skill-button-primary profile-save-button" type="submit" disabled={savingInterests}>{savingInterests ? "Saving…" : "Save interests"}</button>
        </form>
      </section>
      <section className="profile-section profile-status-settings">
        <div className="section-head"><div><span className="mini-label">PROFILE PRIVACY</span><h2>Your status, your choice.</h2></div></div>
        <form onSubmit={saveProfileStatus}>
          <label className="profile-setting-label">Profile visibility<select value={profileVisibility} onChange={(event) => setProfileVisibility(event.target.value as "public" | "private")}><option value="public">Public profile</option><option value="private">Private profile</option></select></label>
          <label className="profile-setting-label">Listening note <span>SELF-REPORTED · NOT CONNECTED TO A MUSIC PROVIDER</span><input value={musicStatus} onChange={(event) => setMusicStatus(event.target.value)} maxLength={140} placeholder="What are you listening to?" /></label>
          <label className="profile-setting-label">Mood / status<input value={moodStatus} onChange={(event) => setMoodStatus(event.target.value)} maxLength={80} placeholder="A short note for your profile..." /></label>
          <label className="profile-checkbox"><input type="checkbox" checked={showMusicStatus} onChange={(event) => setShowMusicStatus(event.target.checked)} /> Show my listening note on my public profile</label>
          <p className="profile-privacy-note">Private profiles are hidden from other accounts. Email, date of birth, and contact details are never included in public profile responses.</p>
          {statusMessage && <p className={statusMessage.includes("saved") ? "profile-save-message" : "create-error"} role="status">{statusMessage}</p>}
          <button className="skill-button skill-button-primary profile-save-button" type="submit" disabled={savingStatus}>{savingStatus ? "Saving…" : "Save profile settings"}</button>
        </form>
      </section>
      <div className="profile-columns">
        <section className="profile-section"><div className="section-head"><div><span className="mini-label">INTEREST DNA</span><h2>Your evolving orbit</h2></div><Link to="/mix" className="text-link">Tune mix <ArrowRight size={14} /></Link></div>
          {profileInterests.length ? <div className="interest-dna">{profileInterests.map((interest, index) => <span key={interest} className={`dna-node dna-${index % 5}`}>{interest}</span>)}</div> : <p className="inline-empty">Choose interests above to build your Interest DNA.</p>}
          <div className="galaxy-map"><div className="galaxy-map-title"><span className="mini-label">KNOWLEDGE GALAXY</span><small>Choose a node to explore that topic</small></div>{profileInterests.length ? <div className="galaxy-nodes">{profileInterests.map((interest, index) => <Link className={`galaxy-node dna-${index % 5}`} key={interest} to={`/explore?topic=${encodeURIComponent(interest)}`}><Orbit size={12} />{interest}</Link>)}</div> : <div className="galaxy-empty">Choose interests to reveal your connected topics.<Link to="/mix">Tune your mix <ArrowRight size={13} /></Link></div>}</div>
        </section>
        <section className="profile-section"><div className="section-head"><div><span className="mini-label">EVOLUTION TIMELINE</span><h2>Recent signals</h2></div></div>
          {activity.length ? <div className="activity-timeline">{activity.map((item) => <div className="activity-item" key={item.id}><span className="activity-dot" /><div><strong>{item.text}</strong><small>{relativeDate(item.date)}</small></div></div>)}</div> : <p className="inline-empty">Your discoveries and creations will begin to appear here.</p>}
        </section>
      </div>
      <section className="achievements"><div className="section-head"><div><span className="mini-label">MILESTONES</span><h2>Your discovery trail</h2></div></div>{earned.length ? <div className="achievement-list">{earned.map((item) => <span key={item}><Sparkles size={16} />{item}</span>)}</div> : <p className="inline-empty">Your first milestone is waiting. Save a discovery or share an idea.</p>}</section>
      <section className="profile-section profile-posts"><div className="section-head"><div><span className="mini-label">YOUR VOICE</span><h2>Posts & threads</h2></div><Link to="/create" className="text-link">Create <Plus size={14} /></Link></div>
        {ownPosts.map((post) => <article className="profile-post-row" key={post.id}><strong>{post.title || post.content.slice(0, 80)}</strong><span>{relativeDate(post.createdAt)} · {post.poll ? "Poll" : "Post"} · saved to VYORA</span></article>)}
        {store.posts.map((post) => <article className="profile-post-row" key={`local-${post.id}`}><strong>{post.title || post.body.slice(0, 80)}</strong><span>{relativeDate(post.createdAt)} · {post.parts.length > 1 ? `${post.parts.length}-part thread` : "Browser-only post"}</span></article>)}
        {!ownPosts.length && !store.posts.length && <div className="profile-post-empty"><p className="inline-empty">Nothing published yet. Your first post will show up here.</p><Link className="text-link" to="/create">Create a post <ArrowRight size={14} /></Link></div>}
      </section>
      {editing && <div className="modal-backdrop" role="presentation"><form className="skill-account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-dialog-title" onSubmit={saveAccount}><button className="modal-close" type="button" aria-label="Close account settings" onClick={() => setEditing(false)}><X size={18} /></button><span className="mini-label">ACCOUNT SETTINGS</span><h2 id="account-dialog-title">Update your account.</h2><label>First name<input name="firstName" defaultValue={user.firstName || firstName(user.name)} maxLength={50} required /></label><label>Last name<input name="lastName" defaultValue={user.lastName || lastName(user.name)} maxLength={50} required /></label><label>Email address<input name="email" type="email" defaultValue={user.email} required /></label><label>Date of birth<input name="dateOfBirth" type="date" defaultValue={user.dateOfBirth || ""} max={new Date().toISOString().slice(0, 10)} /></label><label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>{accountMessage && <p className="account-form-error" role="alert">{accountMessage}</p>}<div className="account-dialog-actions"><button className="skill-button skill-button-outline" type="button" onClick={() => setEditing(false)}>Cancel</button><button className="skill-button skill-button-primary" type="submit" disabled={savingAccount}>{savingAccount ? "Saving…" : "Save account"}</button></div></form></div>}
    </>
  );
}

function PublicProfilePage({ id, token }: { id: string; token: string | null }) {
  const [profile, setProfile] = useState<PublicProfileResponse["profile"]>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setError("Sign in to view profiles.");
      return;
    }
    let active = true;
    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<PublicProfileResponse>(`/api/profile/${encodeURIComponent(id)}`, {}, token);
        const data = response.data as PublicProfileResponse;
        if (!response.ok || !data.profile) throw new Error(data.message || "This profile is unavailable.");
        if (active) setProfile(data.profile);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "This profile is unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [id, token]);

  if (loading) return <ProfileSkeleton />;
  if (error || !profile) return <div className="skill-empty"><div className="empty-orbit"><Orbit /></div><h3>Profile unavailable</h3><p>{error || "This profile could not be loaded."}</p><Link className="text-link" to="/explore">Back to Explore <ArrowRight size={15} /></Link></div>;

  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.name;
  return (
    <section className="public-profile-view">
      <div className="profile-hero">
        <div className="profile-avatar-large">{initials(name)}</div>
        <div className="profile-identity"><span className="mini-label">VYORA MEMBER</span><h2>{name}</h2>
          {profile.moodStatus && <p>{profile.moodStatus}</p>}
          {profile.musicStatus && <small className="profile-self-reported">Listening: {profile.musicStatus} · self-reported</small>}
        </div>
        {profile.createdAt && <span className="profile-member">Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span>}
      </div>
      <section className="profile-section"><div className="section-head"><div><span className="mini-label">INTEREST DNA</span><h2>Topics in orbit</h2></div></div>
        {profile.interests.length ? <div className="interest-dna">{profile.interests.map((interest, index) => <Link className={`dna-node dna-${index % 5}`} key={interest} to={`/explore?topic=${encodeURIComponent(interest)}`}>{interest}</Link>)}</div> : <p className="inline-empty">This member has not shared any interests.</p>}
      </section>
    </section>
  );
}

function MessagesPage() {
  return (
    <section className="message-placeholder">
      <div className="empty-orbit"><MessageCircle size={20} /></div>
      <span className="mini-label">DIRECT MESSAGES</span>
      <h2>Messaging is not connected yet.</h2>
      <p>This project does not have a messaging API, so messages cannot be sent or received here.</p>
      <Link className="skill-button skill-button-outline" to="/explore"><Compass size={15} />Explore discoveries</Link>
    </section>
  );
}

function SearchResultsPage({ query, token }: { query: string; token: string | null }) {
  const [results, setResults] = useState<GlobalSearchApiResponse["results"]>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    if (!token || query.trim().length < 2) {
      setLoading(false);
      setResults(undefined);
      setError(!token ? "Sign in to search VYORA." : "Search needs at least two characters.");
      return () => { active = false; };
    }
    async function loadResults() {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<GlobalSearchApiResponse>(`/api/search?q=${encodeURIComponent(query.trim())}`, {}, token);
        const data = response.data as GlobalSearchApiResponse;
        if (!response.ok || !data.results) throw new Error(data.message || "Search is unavailable.");
        if (active) setResults(data.results);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Search is unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadResults();
    return () => { active = false; };
  }, [query, retry, token]);

  if (loading) return <SearchResultsSkeleton />;
  if (error) return <div className="skill-empty"><div className="empty-orbit"><Search /></div><h3>Search could not finish.</h3><p>{error}</p><button className="skill-button skill-button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>;
  const hasResults = !!results && (results.people.length > 0 || results.posts.length > 0 || results.hashtags.length > 0);
  if (!hasResults || !results) return <div className="skill-empty"><div className="empty-orbit"><Search /></div><h3>No results for “{query}”.</h3><p>Try a different name, post phrase, or hashtag.</p><Link className="text-link" to="/explore">Explore topics <ArrowRight size={15} /></Link></div>;

  return (
    <div className="search-results-page">
      <p className="search-results-caption">Results for <strong>{query}</strong> · public profiles and posts only</p>
      {results.people.length > 0 && <section className="search-result-section"><h2>People</h2>{results.people.map((person) => <Link className="search-result-row" to={`/members/${person.id}`} key={person.id}><span className="search-result-avatar">{initials(person.name)}</span><span><strong>{person.name}</strong><small>Public VYORA profile</small></span><ArrowRight size={16} /></Link>)}</section>}
      {results.posts.length > 0 && <section className="search-result-section"><h2>Posts</h2>{results.posts.map((post) => <article className="search-result-post" key={post.id}><Link to={`/posts/${post.id}`}><strong>{post.title || post.excerpt}</strong><p>{post.excerpt}</p><small>By {post.authorName} · {relativeDate(post.createdAt)}</small></Link>{post.tags.length > 0 && <div className="post-tags">{post.tags.map((tag) => <Link key={tag} to={`/search?q=${encodeURIComponent(`#${tag}`)}`}>#{tag}</Link>)}</div>}</article>)}</section>}
      {results.hashtags.length > 0 && <section className="search-result-section"><h2>Hashtags</h2><div className="search-hashtag-list">{results.hashtags.map((tag) => <Link className="search-hashtag" to={`/search?q=${encodeURIComponent(`#${tag}`)}`} key={tag}>#{tag}<ArrowRight size={14} /></Link>)}</div></section>}
    </div>
  );
}

function PostDetailPage({ id, token, currentUserId, onVote, onDelete }: {
  id: string;
  token: string | null;
  currentUserId: string;
  onVote: (post: ApiPost) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const [post, setPost] = useState<ApiPost>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadPost() {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<PostApiResponse>(`/api/posts/${encodeURIComponent(id)}`, {}, token);
        const data = response.data as PostApiResponse;
        if (!response.ok || !data.post) throw new Error(data.message || "This post is unavailable.");
        if (active) setPost(data.post);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "This post is unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPost();
    return () => { active = false; };
  }, [id, retry, token]);

  if (loading) return <FeedSkeleton count={1} />;
  if (error || !post) return <div className="skill-empty"><div className="empty-orbit"><FileText /></div><h3>Post unavailable</h3><p>{error || "This post could not be loaded."}</p><button className="skill-button skill-button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>;
  return <PersistentPostCard post={post} token={token} currentUserId={currentUserId} onVote={(nextPost) => { setPost(nextPost); onVote(nextPost); }} onDelete={onDelete} />;
}

function FeedSkeleton({ count = 3 }: { count?: number }) {
  return <div className="feed-skeleton-list" role="status" aria-label="Loading feed" aria-busy="true">
    <span className="sr-only">Loading feed posts</span>
    {Array.from({ length: count }, (_value, index) => <div className="feed-skeleton" key={index}><i /><div><b /><span /><span /><em /></div></div>)}
  </div>;
}

function ExploreSkeleton() {
  return <div className="discovery-grid explore-skeleton-grid" role="status" aria-label="Loading discoveries" aria-busy="true">
    <span className="sr-only">Loading discovery cards</span>
    {Array.from({ length: 6 }, (_value, index) => <div className="explore-skeleton" key={index}><i /><b /><span /><span /></div>)}
  </div>;
}

function ProfileSkeleton() {
  return <div className="profile-skeleton" role="status" aria-label="Loading profile" aria-busy="true">
    <span className="sr-only">Loading profile</span><i /><div><b /><span /><span /></div>
    <div className="profile-skeleton-sections"><span /><span /></div>
  </div>;
}

function SearchResultsSkeleton() {
  return <div className="search-skeleton" role="status" aria-label="Loading search results" aria-busy="true">
    <span className="sr-only">Loading search results</span>{Array.from({ length: 4 }, (_value, index) => <span key={index} />)}
  </div>;
}

function ConfirmDialog({ title, description, confirmLabel, busy = false, onCancel, onConfirm }: {
  title: string;
  description: string;
  confirmLabel: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !busy) {
      onCancel();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
    if (!buttons?.length) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return <div className="modal-backdrop confirm-backdrop" role="presentation" onMouseDown={(event) => { if (!busy && event.target === event.currentTarget) onCancel(); }}>
    <section className="confirm-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" onKeyDown={handleKeyDown}>
      <span className="confirm-icon"><Trash2 size={18} /></span>
      <h2 id="confirm-title">{title}</h2><p id="confirm-description">{description}</p>
      <div className="confirm-actions"><button ref={cancelRef} className="skill-button skill-button-outline" type="button" disabled={busy} onClick={onCancel}>Cancel</button><button className="skill-button confirm-destructive" type="button" disabled={busy} onClick={onConfirm}>{confirmLabel}</button></div>
    </section>
  </div>;
}

function SurpriseModal({ card, onClose, onSave }: { card: DiscoverCard; onClose: () => void; onSave: () => void }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="surprise-modal" role="dialog" aria-modal="true" aria-labelledby="surprise-title"><button className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button><div className={`surprise-art art-${card.color}`}>{card.symbol}</div><span className="mini-label">YOUR SURPRISE QUEST · {card.topic.toUpperCase()}</span><h2 id="surprise-title">{card.title}</h2><p>{card.summary}</p><div className="surprise-actions"><button className="skill-button skill-button-outline" onClick={onClose}>Another time</button><button className="skill-button skill-button-primary" onClick={onSave}><Bookmark size={15} />Save for later</button></div><small>Editorial sample · saved only to this browser</small></section></div>;
}

function isQuestStore(value: unknown): value is QuestStore {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<QuestStore>;
  return Array.isArray(item.posts) && Array.isArray(item.liked) && Array.isArray(item.saved) && !!item.savedAt && typeof item.savedAt === "object"
    && Array.isArray(item.reposted) && !!item.comments && typeof item.comments === "object"
    && Array.isArray(item.interests) && Array.isArray(item.collections) && Array.isArray(item.followed)
    && item.collections.every((collection) => !!collection && Array.isArray(collection.items));
}

function addOrRemove(items: string[], value: string): string[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

function toggleSaved(previous: QuestStore, id: string): QuestStore {
  const saved = addOrRemove(previous.saved, id);
  const savedAt = { ...previous.savedAt };
  if (saved.includes(id)) savedAt[id] = new Date().toISOString();
  else delete savedAt[id];
  return { ...previous, saved, savedAt };
}

type SavedItem = Pick<DiscoverCard, "id" | "title" | "topic" | "color" | "symbol"> & { source: string };

function getSavedItem(id: string, store: QuestStore): SavedItem | null {
  const discovery = discoveries.find((card) => card.id === id);
  if (discovery) return { ...discovery, source: "Editorial sample" };
  const post = store.posts.find((item) => item.id === id);
  if (!post) return null;
  return {
    id: post.id,
    title: post.title || post.body.slice(0, 60),
    topic: post.tags[0] || "Your post",
    color: "pink",
    symbol: "✳",
    source: "Your post",
  };
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SQ";
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "";
}

function lastName(name: string): string {
  return name.trim().split(/\s+/).slice(1).join(" ");
}

function newId(): string {
  return globalThis.crypto.randomUUID();
}

function relativeDate(value: string): string {
  if (!value) return "date unavailable";
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function rankDiscoveries(interests: string[]): DiscoverCard[] {
  if (!interests.length) return discoveries;
  const priority = new Map(interests.map((interest, index) => [interest, index]));
  return [...discoveries].sort((first, second) =>
    (priority.get(first.topic) ?? Number.MAX_SAFE_INTEGER)
    - (priority.get(second.topic) ?? Number.MAX_SAFE_INTEGER));
}

function randomDiscovery(interests: string[] = []): DiscoverCard {
  const options = discoveries.filter((card) => !interests.length || interests.includes(card.topic));
  return options[Math.floor(Math.random() * options.length)] || discoveries[0];
}
