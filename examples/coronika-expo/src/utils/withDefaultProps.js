import React from 'react';

// React 19 no longer applies `defaultProps` to function components (React 18 filled every prop left undefined). A library
// of the original's era that still declares them on a function component, here react-native-countdown-circle-timer 2.3.10
// (`ariaLabel: 'Countdown timer'`, `rotation: 'clockwise'`, ...), gets them back through this wrapper, with React 18's rule.
const withDefaultProps = (Component) => {
  const defaults = Component.defaultProps || {};
  const Wrapped = (props) => {
    const merged = { ...props };
    for (const key of Object.keys(defaults)) if (merged[key] === undefined) merged[key] = defaults[key];
    return React.createElement(Component, merged);
  };
  Wrapped.displayName = `withDefaultProps(${Component.displayName || Component.name || 'Component'})`;
  return Wrapped;
};

export default withDefaultProps;
