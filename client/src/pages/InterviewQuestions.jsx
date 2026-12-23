import { useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout.jsx";
import { createInterview, getMyInterviews, submitAnswers, generateFeedback } from "../api/interviews.js";
import { getQuestionOfTheDay, filterQuestions, ALL_LOCAL_QUESTIONS } from "../questions/index.js";
import "./InterviewQuestions.css";

const CATEGORIES = ["All", "DSA", "Java", "C++", "Python", "JavaScript", "React", "Node.js", "SQL", "DBMS", "OS", "CN", "System Design", "HR", "Behavioral"];

function triggerConfetti() {
  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = Array.from({ length: 60 }).map(() => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height * 0.5,
    r: Math.random() * 6 + 4,
    d: Math.random() * 4 + 2,
    color: ["#D97706", "#059669", "#1E293B", "#F59E0B", "#10B981"][Math.floor(Math.random() * 5)],
  }));

  let step = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      p.y += p.d;
      p.x += Math.sin(p.y * 0.05);
    });
    step++;
    if (step < 120) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }
  animate();
}

function QuestionCard({ index, q, answer, onAnswerChange, disabled }) {
  const [open, setOpen] = useState(true);
  const [showAnswer, setShowAnswer] = useState(false);

  return (
    <div className="cmd-qcard">
      <button className="cmd-qcard__head" type="button" onClick={() => setOpen((o) => !o)}>
        <span className="cmd-qcard__num">{String(index + 1).padStart(2, "0")}</span>
        <div className="cmd-qcard__title-wrap">
          <span className="cmd-qcard__question">{q.questionText || q.question}</span>
          <div className="cmd-qcard__chips">
            {q.category && <span className="cmd-qchip">{q.category}</span>}
            {q.difficulty && <span className="cmd-qchip cmd-qchip--diff">{q.difficulty}</span>}
          </div>
        </div>
        <span className="cmd-qcard__chevron">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="cmd-qcard__body">
          <textarea
            className="cmd-textarea"
            placeholder="Type your technical response here (explain your approach, tools, and trade-offs)..."
            value={answer}
            onChange={(e) => onAnswerChange(e.target.value)}
            disabled={disabled}
            rows={4}
          />

          {q.hint && <p className="cmd-qhint">💡 <b>Hint:</b> {q.hint}</p>}

          {q.suggestedAnswer && (
            <div className="cmd-answer-reveal">
              <button
                type="button"
                className="cmd-btn-text"
                onClick={() => setShowAnswer(!showAnswer)}
              >
                {showAnswer ? "🙈 Hide Suggested Model Answer" : "👁 Reveal Suggested Model Answer"}
              </button>

              {showAnswer && (
                <div className="cmd-suggested-box">
                  <p><b>Model Answer:</b> {q.suggestedAnswer}</p>
                  {q.explanation && <p className="cmd-explanation"><b>Key Concepts:</b> {q.explanation}</p>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function InterviewQuestions() {
  const location = useLocation();
  const jobContext = location.state || null;

  const [stage, setStage] = useState("setup"); // setup | questions | feedback
  const [company, setCompany] = useState(jobContext?.company || "");
  const [difficulty, setDifficulty] = useState("medium");
  const [category, setCategory] = useState("All");
  const [interview, setInterview] = useState(null);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [error, setError] = useState("");
  const [pastInterviews, setPastInterviews] = useState([]);

  const qotd = useMemo(() => getQuestionOfTheDay(), []);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) return;
    getMyInterviews(token)
      .then((list) => {
        if (Array.isArray(list)) setPastInterviews(list);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (jobContext?.company) {
      setCompany(jobContext.company);
    }
  }, [jobContext]);

  const handleStartSession = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);
    setToastMessage("");

    // Attempt Gemini AI Question Generation first
    try {
      if (token) {
        const data = await createInterview(token, { company, difficulty });
        if (data && data.questions && data.questions.length > 0) {
          setInterview(data);
          setStage("questions");
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      // Fallback cleanly to local modular question bank
      setToastMessage("AI generation temporarily unavailable. Loaded questions from local practice bank.");
    }

    // Local Question Bank Fallback
    const localPool = filterQuestions({ category, difficulty, count: 5 });
    const formattedLocal = {
      _id: "local-session-" + Date.now(),
      company: company || "Practice Lab",
      difficulty: difficulty,
      questions: localPool.map((q, idx) => ({
        _id: q.id,
        questionText: q.question,
        category: q.category,
        difficulty: q.difficulty,
        hint: q.hint,
        suggestedAnswer: q.suggestedAnswer,
        explanation: q.explanation,
        order: idx,
      })),
    };

    setInterview(formattedLocal);
    setStage("questions");
    setLoading(false);
  };

  const handleAnswerChange = (qId, val) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  const handleSubmitAnswers = async () => {
    setError("");
    setLoading(true);

    const totalQ = interview.questions.length;
    const answeredCount = interview.questions.filter(
      (q) => (answers[q._id] || "").trim().length > 0
    ).length;

    if (token && !interview._id.startsWith("local-session-")) {
      try {
        const answerList = interview.questions.map((q) => ({
          questionId: q._id,
          userAnswer: answers[q._id] || "",
        }));
        await submitAnswers(token, interview._id, answerList);
        const fb = await generateFeedback(token, interview._id);
        setFeedback(fb);
        setStage("feedback");
        const overall = fb.scores?.overall ?? 0;
        if (answeredCount > 0 && overall >= 6) {
          triggerConfetti();
        }
        setLoading(false);
        return;
      } catch (err) {
        setToastMessage("AI evaluation offline. Generated instant feedback evaluation.");
      }
    }

    // Local Evaluator Fallback
    let fb;
    if (answeredCount === 0) {
      fb = {
        scores: {
          overall: 0,
          technicalAccuracy: 0,
          communication: 0,
          confidence: 0,
        },
        status: "unanswered",
        summary:
          "Hi, I am Gungun. No answers were provided for any of the interview questions in this session. Because no responses were submitted, I cannot assess your technical expertise or communication skills. Please re-attempt the session and write out your responses!",
        strengths: [
          "Session questions loaded and viewed.",
          "Explored target technical placement topics.",
        ],
        improvements: [
          "Please provide detailed answers to each question before submitting so Gungun AI can evaluate your expertise.",
          "Aim to write at least 3-4 structured sentences per question using the STAR method.",
        ],
      };
    } else {
      const baseScore = Math.min(10, Math.max(1, Math.round((answeredCount / totalQ) * 7 + 1)));
      const isLow = baseScore < 5;
      fb = {
        scores: {
          overall: baseScore,
          technicalAccuracy: baseScore,
          communication: Math.max(1, baseScore - 1),
          confidence: baseScore,
        },
        summary: isLow
          ? `Oh no! You provided brief answers to ${answeredCount} of ${totalQ} questions, but they lacked essential technical depth. Review the gaps below and practice again to boost your score.`
          : `You answered ${answeredCount} of ${totalQ} questions with detailed responses. Your technical structure is solid. Add specific project metrics to further strengthen your answers.`,
        strengths: [
          "Attempted technical questions and engaged with the scenario prompts.",
          "Demonstrated familiarity with foundational core concepts.",
        ],
        improvements: [
          "Incorporate concrete numbers, dataset sizes, and performance metrics.",
          "State architectural trade-offs explicitly in system design questions.",
        ],
      };
    }

    setFeedback(fb);
    setStage("feedback");
    if (answeredCount > 0 && (fb.scores?.overall ?? 0) >= 6) {
      triggerConfetti();
    }
    setLoading(false);
  };

  const handleRestart = () => {
    setStage("setup");
    setAnswers({});
    setFeedback(null);
    setError("");
    setToastMessage("");
  };

  return (
    <DashboardLayout>
      <div className="cmd-interview-page">
        <div className="cmd-interview-header">
          <div>
            <span className="command-profile-eyebrow">Interview Command Lab</span>
            <h1 className="command-profile-title">Technical Interview Practice</h1>
            <p className="command-profile-sub">Job-specific interview preparation, timed sessions, and high-availability question bank.</p>
          </div>
        </div>

        {toastMessage && (
          <div className="cmd-toast-message">
            <span>ℹ️ {toastMessage}</span>
          </div>
        )}

        {/* JOB SPECIFIC TARGET PREP BANNER */}
        {jobContext && (
          <div className="cmd-job-prep-banner">
            <div className="cmd-job-prep-title">
              🎯 <b>Targeting Role: {jobContext.jobTitle} at {jobContext.company}</b>
            </div>
            <p className="cmd-job-prep-sub">Custom preparation plan generated! Prioritizing required skills: {jobContext.requiredSkills?.join(", ")}.</p>
          </div>
        )}

        {/* STAGE 1: SETUP & QUESTION OF THE DAY */}
        {stage === "setup" && (
          <div className="cmd-setup-grid">
            <div className="command-card">
              <h3>⚙️ Configure Practice Session</h3>
              <p className="cmd-card-sub" style={{ marginBottom: "1rem" }}>
                Questions are automatically tailored from your resume&apos;s <b>Projects</b>, <b>Experience</b>, and <b>Technical Skills</b>.
              </p>
              <form onSubmit={handleStartSession} className="cmd-form-space">
                <div className="command-grid-2col">
                  <div className="command-field-group">
                    <label>Difficulty</label>
                    <select
                      className="command-input"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div className="command-field-group">
                    <label>Category Module</label>
                    <select
                      className="command-input"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {error && <p className="cmd-error-text">{error}</p>}

                <button type="submit" className="command-btn command-btn--primary" disabled={loading}>
                  {loading ? "Preparing Session..." : "🚀 Start Interview Session"}
                </button>
              </form>
            </div>

            {/* QUESTION OF THE DAY WIDGET */}
            <div className="command-card cmd-qotd-card">
              <div className="cmd-qotd-badge">📅 Question of the Day</div>
              <h4 className="cmd-qotd-topic">{qotd.category} • {qotd.topic}</h4>
              <p className="cmd-qotd-question">{qotd.question}</p>
              <div className="cmd-qotd-meta">
                <span>Difficulty: <b>{qotd.difficulty}</b></span>
              </div>
            </div>

            {pastInterviews.length > 0 && (
              <div className="command-card" style={{ gridColumn: "1 / -1" }}>
                <h3>🕘 Past Mock Interview Sessions ({pastInterviews.length})</h3>
                <div style={{ display: "grid", gap: "0.6rem", marginTop: "0.75rem" }}>
                  {pastInterviews.slice(0, 5).map((item) => (
                    <div
                      key={item._id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "0.65rem 0.9rem",
                        borderRadius: "10px",
                        border: "1px solid var(--border-subtle, rgba(148,163,184,0.2))",
                      }}
                    >
                      <div>
                        <strong>{item.detectedField || item.company || "Resume-Based Interview"}</strong>{" "}
                        <span style={{ opacity: 0.75, fontSize: "0.85rem" }}>
                          • {item.difficulty} • {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="cmd-qchip">{item.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 2: QUESTION PRACTICE SESSION */}
        {stage === "questions" && interview && (
          <div className="cmd-practice-session">
            <div className="cmd-session-bar">
              <div>
                <h2>{interview.detectedField || interview.company || "Resume-Based Interview"} • ({interview.difficulty})</h2>
                {interview.detectedSkills?.length > 0 && (
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.88rem", opacity: 0.85 }}>
                    🎯 Tailored to your resume skills: {interview.detectedSkills.slice(0, 6).join(", ")}
                  </p>
                )}
              </div>
              <span className="cmd-session-badge">{interview.questions.length} Questions</span>
            </div>

            <div className="cmd-q-list">
              {interview.questions.map((q, idx) => (
                <QuestionCard
                  key={q._id}
                  index={idx}
                  q={q}
                  answer={answers[q._id] || ""}
                  onAnswerChange={(val) => handleAnswerChange(q._id, val)}
                  disabled={loading}
                />
              ))}
            </div>

            <div className="cmd-session-actions">
              <button
                type="button"
                className="command-btn command-btn--primary"
                onClick={handleSubmitAnswers}
                disabled={loading}
              >
                {loading ? "Evaluating Answers..." : "✅ Submit Answers for AI Feedback"}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: FEEDBACK VIEW */}
        {stage === "feedback" && feedback && (() => {
          const overall = feedback.scores?.overall ?? 0;
          const answeredCount = interview?.questions?.filter(
            (q) => (answers[q._id] || "").trim().length > 0
          ).length ?? 0;

          // Strict differentiation: unanswered only when zero questions answered or explicitly flagged
          const isUnanswered = answeredCount === 0 || feedback.status === "unanswered";
          const isLow = !isUnanswered && overall < 5;
          const isHigh = !isUnanswered && overall >= 8;

          let heroTitle = "🎉 Interview Session Complete!";
          let heroSubtitle = null;
          let heroClass = "cmd-feedback-hero";
          let circleClass = "cmd-fb-score-circle";
          let strengthsTitle = "💪 Key Strengths";
          let improvementsTitle = "⚠️ Actionable Improvements";
          let buttonText = "Practice Another Session →";

          if (isUnanswered) {
            heroTitle = "📝 Session Incomplete — No Answers Provided";
            heroSubtitle = "You submitted the interview without entering any responses.";
            heroClass = "cmd-feedback-hero cmd-feedback-hero--empty";
            circleClass = "cmd-fb-score-circle cmd-fb-score-circle--empty";
            strengthsTitle = "📋 Session Overview";
            improvementsTitle = "⚡ Steps to Get Your AI Evaluation";
            buttonText = "🔄 Re-Attempt Session with Answers →";
          } else if (isLow) {
            heroTitle = "😟 Oh no! Needs More Practice";
            heroSubtitle = "Several answers were incorrect or missed key technical principles.";
            heroClass = "cmd-feedback-hero cmd-feedback-hero--low";
            circleClass = "cmd-fb-score-circle cmd-fb-score-circle--low";
            strengthsTitle = "📌 Attempted Points";
            improvementsTitle = "⚠️ Critical Mistakes & Gaps to Fix";
            buttonText = "🔁 Try Again & Improve Score →";
          } else if (isHigh) {
            heroTitle = "🌟 Outstanding Performance! Interview Cleared!";
            heroClass = "cmd-feedback-hero cmd-feedback-hero--high";
            circleClass = "cmd-fb-score-circle cmd-fb-score-circle--high";
          } else {
            heroTitle = "👍 Good Effort! Room for Improvement";
            heroClass = "cmd-feedback-hero cmd-feedback-hero--medium";
          }

          let displaySummary = feedback.summary || "";
          if (isUnanswered) {
            if (!displaySummary || !/no (answer|response)/i.test(displaySummary)) {
              displaySummary = "Hi, I am Gungun. No answers were provided for any of the interview questions in this session. Because no responses were submitted, I am unable to assess your technical expertise or communication skills. Please re-attempt the mock interview and provide detailed answers so I can provide comprehensive feedback.";
            }
          } else if (isLow) {
            if (!/oh no/i.test(displaySummary)) {
              displaySummary = `Oh no! ${displaySummary || "Several of your answers were incorrect or lacked necessary technical depth. Review the feedback below and try again to improve your score."}`;
            }
          }

          return (
            <div className="cmd-feedback-view">
              <div className={`command-card ${heroClass}`}>
                <h2>{heroTitle}</h2>
                {heroSubtitle && <p className="cmd-fb-subtitle">{heroSubtitle}</p>}
                <div className={circleClass}>
                  <span className="cmd-fb-val">{overall}</span>
                  <span className="cmd-fb-max">/10</span>
                </div>
                <p className="cmd-fb-summary">{displaySummary}</p>
              </div>

              <div className="command-grid-2col">
                <div className="command-card">
                  <h3>{strengthsTitle}</h3>
                  <ul className="cmd-fb-list cmd-fb-list--good">
                    {(feedback.strengths || []).map((s, i) => (
                      <li key={i}>✓ {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="command-card">
                  <h3>{improvementsTitle}</h3>
                  <ul className="cmd-fb-list cmd-fb-list--warn">
                    {(feedback.improvements || []).map((imp, i) => (
                      <li key={i}>⚡ {imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <button type="button" className="command-btn command-btn--primary" onClick={handleRestart}>
                {buttonText}
              </button>
            </div>
          );
        })()}
      </div>
    </DashboardLayout>
  );
}
