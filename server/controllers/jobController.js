const Job = require("../models/Job");

const DEFAULT_JOBS = [
  {
    jobId: "google-swe-intern",
    company: "Google",
    mark: "G",
    role: "Software Engineering Intern",
    location: "Bengaluru",
    workMode: "Hybrid",
    type: "Internship",
    packageLpa: "18 LPA",
    experience: "Freshers / Students",
    deadline: "Due in 3 days",
    careerUrl: "https://careers.google.com/jobs/results/",
    skills: ["DSA", "JavaScript", "React", "Problem Solving", "SQL"],
    preferredSkills: ["Node.js", "System Design"],
    summary: "Build scalable web systems and product features used by millions globally.",
  },
  {
    jobId: "microsoft-ase",
    company: "Microsoft",
    mark: "M",
    role: "Associate Software Engineer",
    location: "Hyderabad",
    workMode: "Hybrid",
    type: "Full-time",
    packageLpa: "21 LPA",
    experience: "Freshers",
    deadline: "Due in 5 days",
    careerUrl: "https://jobs.careers.microsoft.com/global/en/search",
    skills: ["C++", "Java", "OOP", "System Design", "Cloud"],
    preferredSkills: ["Azure", "Docker"],
    summary: "Develop cloud-backed platform services with high engineering reliability.",
  },
  {
    jobId: "amazon-sde-i",
    company: "Amazon",
    mark: "A",
    role: "SDE I",
    location: "Chennai",
    workMode: "On-site",
    type: "Full-time",
    packageLpa: "24 LPA",
    experience: "Freshers",
    deadline: "Due today",
    careerUrl: "https://www.amazon.jobs/en/search",
    skills: ["Java", "DSA", "Node.js", "SQL", "DBMS"],
    preferredSkills: ["AWS", "Microservices"],
    summary: "Architect backend APIs and transaction processing engines at scale.",
  },
  {
    jobId: "tcs-ninja",
    company: "TCS",
    mark: "T",
    role: "TCS Ninja Developer",
    location: "Pan India",
    workMode: "On-site",
    type: "Full-time",
    packageLpa: "3.6 LPA",
    experience: "Freshers",
    deadline: "Campus Drive",
    careerUrl: "https://www.tcs.com/careers/india",
    skills: ["Java", "SQL", "Python", "Communication"],
    preferredSkills: ["Web Basics"],
    summary: "Entry-level engineering role for campus hiring and enterprise delivery.",
  },
  {
    jobId: "infosys-ses",
    company: "Infosys",
    mark: "I",
    role: "Systems Engineer Specialist",
    location: "Mysuru / Bengaluru",
    workMode: "On-site",
    type: "Full-time",
    packageLpa: "9.5 LPA",
    experience: "Freshers",
    deadline: "Campus Drive",
    careerUrl: "https://www.infosys.com/careers/apply.html",
    skills: ["Python", "DBMS", "Java", "Problem Solving"],
    preferredSkills: ["Cloud Fundamentals"],
    summary: "Specialist role focused on enterprise application development and problem solving.",
  },
  {
    jobId: "zoho-dev",
    company: "Zoho",
    mark: "Z",
    role: "Software Developer",
    location: "Chennai",
    workMode: "On-site",
    type: "Full-time",
    packageLpa: "8 LPA",
    experience: "Freshers",
    deadline: "Open",
    careerUrl: "https://www.zoho.com/careers/job-openings.html",
    skills: ["Java", "C++", "JavaScript", "React"],
    preferredSkills: ["Logical Thinking"],
    summary: "Product engineering role with emphasis on algorithmic thinking and clean code.",
  },
  {
    jobId: "atlassian-sde-remote",
    company: "Atlassian",
    mark: "A",
    role: "Junior Software Engineer",
    location: "India (Remote)",
    workMode: "Remote",
    type: "Full-time",
    packageLpa: "26 LPA",
    experience: "Freshers",
    deadline: "Open",
    careerUrl: "https://www.atlassian.com/company/careers",
    skills: ["JavaScript", "React", "Node.js", "REST API", "DSA"],
    preferredSkills: ["TypeScript", "AWS"],
    summary: "Collaborate across distributed engineering teams building developer and collaboration tools.",
  },
];

// @route  GET /api/jobs
const getJobs = async (req, res, next) => {
  try {
    const count = await Job.countDocuments();
    if (count === 0) {
      await Job.insertMany(DEFAULT_JOBS);
    }

    const { q, type, workMode } = req.query;
    const filter = {};
    if (type && type !== "All") filter.type = type;
    if (workMode && workMode !== "All") filter.workMode = workMode;

    let jobs = await Job.find(filter).sort({ createdAt: -1 });
    if (q && q.trim()) {
      const needle = q.trim().toLowerCase();
      jobs = jobs.filter((job) =>
        [job.company, job.role, job.location, job.packageLpa, ...(job.skills || [])]
          .join(" ")
          .toLowerCase()
          .includes(needle)
      );
    }

    res.status(200).json(
      jobs.map((j) => ({
        id: j.jobId,
        _id: j._id,
        company: j.company,
        mark: j.mark,
        role: j.role,
        location: j.location,
        workMode: j.workMode,
        type: j.type,
        packageLpa: j.packageLpa,
        experience: j.experience,
        deadline: j.deadline,
        careerUrl: j.careerUrl,
        skills: j.skills,
        preferredSkills: j.preferredSkills,
        summary: j.summary,
      }))
    );
  } catch (error) {
    next(error);
  }
};

// @route  POST /api/jobs (protected)
const createJob = async (req, res, next) => {
  try {
    const { company, role, location, workMode, type, packageLpa, deadline, careerUrl, skills, preferredSkills, summary } = req.body;
    if (!company || !role) {
      return res.status(400).json({ message: "Company and role are required" });
    }

    const slug = `${company}-${role}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const job = await Job.create({
      jobId: slug,
      company: company.trim(),
      mark: company.trim().charAt(0).toUpperCase(),
      role: role.trim(),
      location: location?.trim() || "Pan India",
      workMode: workMode || "On-site",
      type: type || "Full-time",
      packageLpa: packageLpa?.trim() || "Competitive",
      deadline: deadline?.trim() || "Open",
      careerUrl: careerUrl?.trim() || "",
      skills: Array.isArray(skills) ? skills : [],
      preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : [],
      summary: summary?.trim() || "",
      createdBy: req.user._id,
    });

    res.status(201).json({
      id: job.jobId,
      _id: job._id,
      company: job.company,
      mark: job.mark,
      role: job.role,
      location: job.location,
      workMode: job.workMode,
      type: job.type,
      packageLpa: job.packageLpa,
      experience: job.experience,
      deadline: job.deadline,
      careerUrl: job.careerUrl,
      skills: job.skills,
      preferredSkills: job.preferredSkills,
      summary: job.summary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getJobs, createJob, DEFAULT_JOBS };
