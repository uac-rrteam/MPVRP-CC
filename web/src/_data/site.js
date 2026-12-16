const base = `/${(process.env.PAGES_BASE || '/').split('/').filter(Boolean).join('/')}`.replace(/^\/$/, '') + '/';
const repository = 'https://github.com/uac-rrteam/MPVRP-CC';

export default {
  base,
  repository,
  // Supply the published Drive PDF and the utilities repository through build configuration.
  problemPdfUrl: process.env.PROBLEM_PDF_URL || '',
  utilitiesUrl: process.env.UTILITIES_REPOSITORY_URL || repository,
  fallbackProblemUrl: `${base}assets/mpvrp-cc-specification.pdf`,
  fallbackSubmittingUrl: `${repository}/blob/main/SUBMITTING.md`,
  contactEmail: 'vratheilhoundji@gmail.com',
  secondContactEmail: 'perrierosas@gmail.com',
  teamUrl: 'https://uac-rrteam.github.io/',
};
