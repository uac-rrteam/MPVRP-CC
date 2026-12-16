const base = `/${(process.env.PAGES_BASE || '/').split('/').filter(Boolean).join('/')}`.replace(/^\/$/, '') + '/';
const repository = 'https://github.com/IFRI-AI-Classes/MPVRP-CC';

export default {
  base,
  repository,
  // Supply the published Drive PDF and the utilities repository through build configuration.
  problemPdfUrl: process.env.PROBLEM_PDF_URL || '',
  utilitiesUrl: process.env.UTILITIES_REPOSITORY_URL || repository,
  fallbackProblemUrl: `${repository}/blob/main/docs/problem.md`,
  fallbackSubmittingUrl: `${repository}/blob/main/SUBMITTING.md`,
  contactEmail: 'vratheilhoundji@gmail.com',
  secondContactEmail: 'perrierosas@gmail.com',
  teamUrl: 'https://uac-rrteam.github.io/',
};
