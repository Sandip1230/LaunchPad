const quotesByRole = {
  lead: [
    'A clear priority is a team’s best shortcut.',
    'Unblock one teammate and the whole team moves.',
    'Good leadership makes the next decision easier for everyone.',
    'Set the direction, then make room for the team to improve it.',
    'A focused sprint starts with work everyone can explain.',
    'The strongest lead turns uncertainty into the next small step.',
    'Protect the team’s focus as carefully as the deadline.',
  ],
  design: [
    'A useful interface makes the right action feel obvious.',
    'Every pixel should help someone understand, decide, or act.',
    'Clarity is a feature users notice by not having to ask.',
    'Design for the moment a teammate is in a hurry.',
    'The best visual detail is one that makes the work easier.',
    'Make the important thing easier to see than everything else.',
    'A good flow respects both the user’s time and attention.',
  ],
  engineering: [
    'Reliable software is built by making failure understandable.',
    'A small, tested change beats a clever change nobody can trust.',
    'Good interfaces between systems make good teamwork possible.',
    'Build the simple path first, then make its edges dependable.',
    'A clear error is the beginning of a useful recovery.',
    'The best abstraction removes a real source of confusion.',
    'Ship work that your teammate can safely build on tomorrow.',
  ],
  quality: [
    'The edge case you find today saves a teammate tomorrow.',
    'A test is a promise that yesterday’s fix still works.',
    'Trust grows when the product behaves well under pressure.',
    'Quality is a habit of checking what users will actually do.',
    'Make the failure visible before it reaches the team.',
    'A careful review turns “probably fine” into confidence.',
    'The fastest fix is the bug caught before the demo.',
  ],
  research: [
    'A good hypothesis gets stronger when the evidence disagrees.',
    'Measure the result that changes the team’s next decision.',
    'Useful models earn trust through clear limits and careful tests.',
    'Follow the signal, not the most impressive chart.',
    'A thoughtful experiment makes uncertainty smaller.',
    'Good data work turns a question into a decision.',
    'Curiosity is productive when it leads to a testable next step.',
  ],
  coordination: [
    'A shared plan is useful when everyone knows their next move.',
    'A timely update can save an entire round of rework.',
    'Make ownership clear and collaboration gets lighter.',
    'A good handoff carries context, not just a task title.',
    'The right reminder arrives before it becomes a blocker.',
    'Keep the plan visible and the team can adapt together.',
    'Small, reliable check-ins keep big goals within reach.',
  ],
  communication: [
    'The best update answers what changed and what happens next.',
    'A clear story helps good work find its audience.',
    'Say the useful thing simply, then give people room to act.',
    'Good communication turns separate effort into shared momentum.',
    'A strong demo makes the team’s decisions easy to understand.',
    'Every message should make the next step clearer.',
    'Tell the truth about progress; trust is part of the product.',
  ],
  teammate: [
    'Progress becomes momentum when the team can see it.',
    'One finished step is better than a perfect plan left untouched.',
    'Share what you learn; the whole team gets faster.',
    'Ask early, build openly, and finish together.',
    'A dependable teammate makes difficult work feel possible.',
    'Your next small contribution can unblock someone else.',
    'Build something useful, then make it better together.',
  ],
};

const classifyRole = (user) => {
  if (user?.role === 'admin') return 'lead';

  const post = user?.post?.trim().toLowerCase() || '';
  if (!post || post === 'unassigned') return 'teammate';
  if (/\b(lead|founder|owner|manager)\b/.test(post)) return 'lead';
  if (/\b(qa|test|quality|security|accessibility)\b/.test(post)) return 'quality';
  if (/\b(ml|ai|data|research|prompt|vision|nlp)\b/.test(post)) return 'research';
  if (/\b(design|ui|ux|visual|graphic|motion)\b/.test(post)) return 'design';
  if (/\b(marketing|social|community|content|communications|pitch|partnership|presenter)\b/.test(post)) {
    return 'communication';
  }
  if (/\b(project|program|operations|coordinator|scrum|event|workshop)\b/.test(post)) {
    return 'coordination';
  }
  if (/\b(developer|engineer|architect|api|database|devops|cloud|platform|software|mobile|web)\b/.test(post)) {
    return 'engineering';
  }
  return 'teammate';
};

const hash = (value) => {
  let result = 0;
  for (const character of value) {
    result = (result * 31 + character.charCodeAt(0)) >>> 0;
  }
  return result;
};

export const getDailyQuote = (user, date = new Date()) => {
  const category = classifyRole(user);
  const identity = user?._id || user?.email || user?.name || 'launchpad-user';
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const quotes = quotesByRole[category];
  const index = (dayNumber + hash(`${identity}:${category}`)) % quotes.length;
  const roleLabel = user?.role === 'admin'
    ? 'team lead'
    : user?.post && user.post !== 'Unassigned'
      ? user.post
      : 'teammate';

  return { text: quotes[index], roleLabel };
};
