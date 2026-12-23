import * as React from 'react';
import { useSelector } from 'react-redux';
import { useThemeSlice } from './slice';
import { selectTheme } from './slice/selectors';
import { themes } from './themes';

// theme.03: the original passed the selected theme object to the CSS-in-JS ThemeProvider. The port keeps the same
// selector and switches the CSS variables of src/styles/index.css with the `dark` class on <html>, before the browser paints.
export const ThemeProvider = (props: { children: React.ReactChild }) => {
  useThemeSlice();

  const theme = useSelector(selectTheme);
  const dark = theme === themes.dark;
  React.useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  return <>{React.Children.only(props.children)}</>;
};
