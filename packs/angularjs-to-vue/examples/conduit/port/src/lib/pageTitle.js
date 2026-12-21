// app.run.js: $rootScope.setPageTitle(title), called on $stateChangeSuccess with the state's `title` (router/index.js) and
// by the controllers that set their own (article, profile articles). Rule routing.15.
import { AppConstants } from '../config.js';

export function setPageTitle(title) {
  let pageTitle = '';
  if (title) {
    pageTitle += title;
    pageTitle += ' \u2014 ';
  }
  pageTitle += AppConstants.appName;
  document.title = pageTitle;
}
