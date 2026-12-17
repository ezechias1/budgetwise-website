// The one place for the website's address, the app's address and the contact email.
//
// When you move to a new domain (for example https://budgetwise.example) or a new
// email (for example hello@budgetwise.example), change the line here and run:
//
//   node i18n/build.mjs
//
// The build swaps the old value for the new one in every page, in sitemap.xml,
// robots.txt, llms.txt and llms-full.txt. No other file needs editing.
export default {
  siteUrl: 'https://budgetwise-website.vercel.app', // no slash at the end
  appUrl: 'https://budget-wise-react.vercel.app', // no slash at the end
  email: 'ezechiasmulamba@gmail.com',
};
