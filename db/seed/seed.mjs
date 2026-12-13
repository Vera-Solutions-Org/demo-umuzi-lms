// Deterministic demo data for Stepladder. Everything here is fictional:
// Launchpad Works, every person and every course.
//
// Each of the three Live courses has a short made-up exam (a Live course needs one). The browser tests answer
// Volunteer Safety Essentials' three questions, so change them together. "Grant Reporting Basics" is a Draft
// with no pages (it can't go Live yet). Maya's completion of the welcome course has no score: it stands for a
// completion from before exams.

export const PEOPLE = [
  { name: "Sam Ortiz", email: "sam.ortiz@launchpadworks.example", role: "admin" },
  { name: "Maya Thompson", email: "maya.thompson@launchpadworks.example", role: "learner" },
  { name: "Jordan Lee", email: "jordan.lee@launchpadworks.example", role: "learner" },
  { name: "Aisha Bello", email: "aisha.bello@launchpadworks.example", role: "learner" },
  { name: "Marcus Webb", email: "marcus.webb@launchpadworks.example", role: "learner" },
  { name: "Priya Nair", email: "priya.nair@launchpadworks.example", role: "learner" },
  { name: "Diego Alvarez", email: "diego.alvarez@launchpadworks.example", role: "learner" },
  { name: "Hannah Kim", email: "hannah.kim@launchpadworks.example", role: "learner" },
  { name: "Tomás Rivera", email: "tomas.rivera@launchpadworks.example", role: "learner" },
  { name: "Grace Okafor", email: "grace.okafor@launchpadworks.example", role: "learner" },
];

export const COURSES = [
  {
    slug: "welcome-to-launchpad-works",
    title: "Welcome to Launchpad Works",
    summary: "Who we are, who we help, and how your first month as a volunteer will go.",
    status: "live",
    exam: [
      {
        question: "Who does Launchpad Works help?",
        options: ["Only school leavers", "People getting ready for interviews and work", "Only employers", "Only volunteers"],
        correctOption: 2,
      },
      {
        question: "If something feels off during a session, who do you ask first?",
        options: ["The participant", "Nobody", "The session lead", "A friend outside the team"],
        correctOption: 3,
      },
    ],
    pages: [
      {
        header: "Our mission",
        body: `<p>Launchpad Works helps people who are new to the job market, returning to work or changing careers get ready for interviews and land a job. We run free workshops, mock interviews and mentoring, and almost all of it depends on <strong>volunteers like you</strong>.</p>
<blockquote><p>Everyone deserves a fair shot at a good job.</p></blockquote>
<p>This short course takes about ten minutes. You can come back to it any time.</p>`,
      },
      {
        header: "Who we help",
        body: `<p>Last year we worked with just over <strong>2,400 participants</strong>. They're as varied as the jobs they're going for:</p>
<ul><li>School and college leavers looking for a first job</li><li>Parents returning to work after a career break</li><li>People changing careers later in life</li><li>Newcomers building a working life in a new country</li></ul>
<p>Everyone is treated with the same respect, whatever brought them to us.</p>`,
      },
      {
        header: "Your first month",
        body: `<h3>Week 1</h3><p>Sit in on a mock interview and a workshop. Watch, ask questions, and get to know the team.</p>
<h3>Weeks 2–3</h3><p>Run sessions with a buddy close by. Your coordinator checks in after each one.</p>
<h3>Week 4</h3><p>Run your own session. A short check-in call wraps up the month.</p>`,
      },
      {
        header: "Who to ask",
        body: `<p>You're never on your own. If something feels off, or you're simply unsure:</p>
<ol><li>Ask the <strong>session lead</strong> first.</li><li>If they're not around, call your <strong>programme coordinator</strong>.</li><li>Out of hours, use the <em>on-call line</em> printed on your badge.</li></ol>
<p>Thanks for joining us. Click <strong>Complete</strong> below to finish this course.</p>`,
      },
    ],
  },
  {
    slug: "volunteer-safety-essentials",
    title: "Volunteer Safety Essentials",
    summary: "Keep yourself, your team and the people we work with safe in every session.",
    status: "live",
    exam: [
      {
        question: "Where should you meet a participant?",
        options: ["At your home", "At their home", "In a centre or an agreed public space", "Anywhere quiet"],
        correctOption: 3,
      },
      {
        question: "Which account do you use to message a participant?",
        options: ["Your Launchpad Works account", "Your personal phone number", "Your social media", "Any of these"],
        correctOption: 1,
      },
      {
        question: "When do you report an incident?",
        options: ["At the end of the month", "Only if someone is hurt", "Never", "The same day"],
        correctOption: 4,
      },
    ],
    pages: [
      {
        header: "Why safety comes first",
        body: `<p>Most sessions are calm and friendly. Safety habits are what keep them that way. This course covers the five things every volunteer should know <strong>before their first session</strong>.</p>`,
      },
      {
        header: "Where you meet",
        body: `<p>Meet participants only in our centres or in agreed public spaces:</p>
<ul><li>Never at your home or theirs.</li><li>Tell the session lead where and when you're meeting.</li><li>Keep the door open or sit where others can see you.</li></ul>`,
      },
      {
        header: "Online sessions",
        body: `<p>Use your Launchpad Works account for video calls and messages, never your personal phone number or social media.</p>
<p><em>If a participant contacts you privately</em>, reply from your work account and let your coordinator know.</p>`,
      },
      {
        header: "When someone is upset",
        body: `<p>Job hunting is stressful, and people sometimes arrive at the hardest moment of their week. If a conversation becomes tense:</p>
<ol><li>Keep your voice low and steady.</li><li>Give them space; don't block a doorway.</li><li>Bring in your session lead early. You don't have to handle it alone.</li></ol>`,
      },
      {
        header: "Reporting an incident",
        body: `<p>Any injury, near miss or safeguarding concern gets reported <strong>the same day</strong>, using the incident form on the volunteer portal. If anyone is in immediate danger, call emergency services first.</p>`,
      },
    ],
  },
  {
    slug: "protecting-personal-information",
    title: "Protecting Personal Information",
    summary: "How we handle the CVs, contact details and stories participants trust us with.",
    status: "live",
    exam: [
      {
        question: "Where should participants' CVs be kept?",
        options: ["On the shared drive", "In your personal email", "At your home", "In a chat app"],
        correctOption: 1,
      },
      {
        question: "You sent an email to the wrong person. What do you do?",
        options: ["Wait and see", "Delete it and say nothing", "Tell your coordinator straight away", "Ask the participant to ignore it"],
        correctOption: 3,
      },
    ],
    pages: [
      {
        header: "Why it matters",
        body: `<p>Participants share CVs, contact details and personal stories with us because they want help finding work. Keeping that information safe is part of earning their trust, and it's also the law.</p>`,
      },
      {
        header: "What counts as personal information",
        body: `<p>Anything that could identify someone, for example:</p>
<ul><li>Names, addresses, phone numbers and email addresses</li><li>CVs, references and employment history</li><li>Health, housing or immigration details</li><li>Photos where a face can be seen</li></ul>`,
      },
      {
        header: "Everyday habits",
        body: `<ul><li>Lock your screen when you step away.</li><li>Never take a participant's CV home.</li><li>Don't discuss a participant by name outside the team.</li><li>Use the shared drive, not personal email or chat apps.</li></ul>`,
      },
      {
        header: "If something goes wrong",
        body: `<p>Lost a sheet of paper? Sent an email to the wrong person? Tell your coordinator <strong>straight away</strong>. A quick report lets us fix most mistakes before they cause harm. Nobody gets in trouble for reporting.</p>`,
      },
    ],
  },
  {
    slug: "running-an-inclusive-event",
    title: "Running an Inclusive Event",
    summary: "Plan job fairs and workshops that everyone can get to, get into and enjoy.",
    status: "draft",
    pages: [
      {
        header: "Start with access",
        body: `<p>Pick venues with step-free entry and an accessible toilet. Say so on the invitation, so people don't have to ask.</p>`,
      },
      {
        header: "Timing and food",
        body: `<p>Avoid major religious holidays and school pick-up times. Offer at least one vegetarian, one vegan and one halal option, clearly labelled.</p>`,
      },
      {
        header: "On the day",
        body: `<p>Put a friendly greeter at the door, keep a quiet corner, and make it easy to leave early without feeling awkward.</p>`,
      },
    ],
  },
  {
    slug: "grant-reporting-basics",
    title: "Grant Reporting Basics",
    summary: "What funders ask for, and how your session records feed our reports.",
    status: "draft",
    pages: [],
  },
];

// Completions: [course slug, learner email, days ago]. Maya has finished the welcome course.
const COMPLETIONS = [
  ["welcome-to-launchpad-works", "maya.thompson@launchpadworks.example", 6],
  ["welcome-to-launchpad-works", "jordan.lee@launchpadworks.example", 20],
  ["welcome-to-launchpad-works", "aisha.bello@launchpadworks.example", 18],
  ["welcome-to-launchpad-works", "marcus.webb@launchpadworks.example", 15],
  ["welcome-to-launchpad-works", "priya.nair@launchpadworks.example", 11],
  ["welcome-to-launchpad-works", "hannah.kim@launchpadworks.example", 4],
  ["welcome-to-launchpad-works", "grace.okafor@launchpadworks.example", 2],
  ["volunteer-safety-essentials", "jordan.lee@launchpadworks.example", 17],
  ["volunteer-safety-essentials", "aisha.bello@launchpadworks.example", 9],
  ["volunteer-safety-essentials", "diego.alvarez@launchpadworks.example", 3],
  ["protecting-personal-information", "jordan.lee@launchpadworks.example", 12],
  ["protecting-personal-information", "priya.nair@launchpadworks.example", 5],
];

const DAY = 24 * 60 * 60 * 1000;

export async function seed(sql) {
  const now = Date.now();
  return sql.begin(async (tx) => {
    const ids = {};
    for (const p of PEOPLE) {
      const [row] = await tx`insert into people (full_name, email, role) values (${p.name}, ${p.email}, ${p.role}) returning id`;
      ids[p.email] = row.id;
    }
    const adminId = ids["sam.ortiz@launchpadworks.example"];

    const courseIds = {};
    let pageCount = 0;
    let questionCount = 0;
    for (const [i, c] of COURSES.entries()) {
      const created = new Date(now - (40 - i * 5) * DAY);
      const [row] = await tx`
        insert into courses (slug, title, summary, status, created_by, created_at, updated_at)
        values (${c.slug}, ${c.title}, ${c.summary}, ${c.status}, ${adminId}, ${created}, ${created})
        returning id`;
      courseIds[c.slug] = row.id;
      for (const [j, page] of c.pages.entries()) {
        await tx`insert into course_pages (course_id, position, header, body_html) values (${row.id}, ${j + 1}, ${page.header}, ${page.body})`;
        pageCount++;
      }
      for (const [j, q] of (c.exam ?? []).entries()) {
        const [o1, o2, o3, o4] = q.options;
        await tx`insert into exam_questions (course_id, position, question, option_1, option_2, option_3, option_4, correct_option)
                 values (${row.id}, ${j + 1}, ${q.question}, ${o1}, ${o2}, ${o3}, ${o4}, ${q.correctOption})`;
        questionCount++;
      }
    }

    for (const [slug, email, daysAgo] of COMPLETIONS) {
      await tx`insert into course_completions (course_id, learner_id, completed_at)
               values (${courseIds[slug]}, ${ids[email]}, ${new Date(now - daysAgo * DAY)})`;
    }

    return { people: PEOPLE.length, courses: COURSES.length, pages: pageCount, questions: questionCount, completions: COMPLETIONS.length };
  });
}
