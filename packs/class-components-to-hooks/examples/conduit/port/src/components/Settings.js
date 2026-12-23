import ListErrors from './ListErrors';
import React, { useEffect, useRef, useState } from 'react';
import agent from '../agent';
import { connect } from 'react-redux';
import {
  SETTINGS_SAVED,
  SETTINGS_PAGE_UNLOADED,
  LOGOUT
} from '../constants/actionTypes';

// The fields the form copies from the current user (componentWillMount and componentWillReceiveProps both did this).
const fromUser = currentUser => ({
  image: currentUser.image || '',
  username: currentUser.username,
  bio: currentUser.bio,
  email: currentUser.email
});

const SettingsForm = props => {
  // constructor state + componentWillMount (which assigned into this.state before the first render) -> a lazy initial state
  // computed from the props of the first render.
  const [state, setState] = useState(() => {
    const initial = { image: '', username: '', bio: '', email: '', password: '' };
    return props.currentUser ? Object.assign(initial, fromUser(props.currentUser)) : initial;
  });

  // componentWillReceiveProps ran on EVERY re-render of the parent (Settings re-renders when the store's settings slice
  // changes, for example inProgress on submit), not only when currentUser changed. A new props object marks such a
  // re-render (the component's own setState keeps the same props object), so the effect depends on `props` and skips the mount.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (props.currentUser) {
      setState(prev => Object.assign({}, prev, fromUser(props.currentUser)));
    }
  }, [props]);

  // this.setState merged one field into the state; a useState setter replaces it, so the update spreads the previous state.
  const updateState = field => ev => {
    const value = ev.target.value;
    setState(prev => Object.assign({}, prev, { [field]: value }));
  };

  const submitForm = ev => {
    ev.preventDefault();

    const user = Object.assign({}, state);
    if (!user.password) {
      delete user.password;
    }

    props.onSubmitForm(user);
  };

  return (
    <form onSubmit={submitForm}>
      <fieldset>

        <fieldset className="form-group">
          <input
            className="form-control"
            type="text"
            placeholder="URL of profile picture"
            value={state.image}
            onChange={updateState('image')} />
        </fieldset>

        <fieldset className="form-group">
          <input
            className="form-control form-control-lg"
            type="text"
            placeholder="Username"
            value={state.username}
            onChange={updateState('username')} />
        </fieldset>

        <fieldset className="form-group">
          <textarea
            className="form-control form-control-lg"
            rows="8"
            placeholder="Short bio about you"
            value={state.bio}
            onChange={updateState('bio')}>
          </textarea>
        </fieldset>

        <fieldset className="form-group">
          <input
            className="form-control form-control-lg"
            type="email"
            placeholder="Email"
            value={state.email}
            onChange={updateState('email')} />
        </fieldset>

        <fieldset className="form-group">
          <input
            className="form-control form-control-lg"
            type="password"
            placeholder="New Password"
            value={state.password}
            onChange={updateState('password')} />
        </fieldset>

        <button
          className="btn btn-lg btn-primary pull-xs-right"
          type="submit"
          disabled={state.inProgress}>
          Update Settings
        </button>

      </fieldset>
    </form>
  );
};

const mapStateToProps = state => ({
  ...state.settings,
  currentUser: state.common.currentUser
});

const mapDispatchToProps = dispatch => ({
  onClickLogout: () => dispatch({ type: LOGOUT }),
  onSubmitForm: user =>
    dispatch({ type: SETTINGS_SAVED, payload: agent.Auth.save(user) }),
  onUnload: () => dispatch({ type: SETTINGS_PAGE_UNLOADED })
});

const Settings = props => {
  return (
    <div className="settings-page">
      <div className="container page">
        <div className="row">
          <div className="col-md-6 offset-md-3 col-xs-12">

            <h1 className="text-xs-center">Your Settings</h1>

            <ListErrors errors={props.errors}></ListErrors>

            <SettingsForm
              currentUser={props.currentUser}
              onSubmitForm={props.onSubmitForm} />

            <hr />

            <button
              className="btn btn-outline-danger"
              onClick={props.onClickLogout}>
              Or click here to logout.
            </button>

          </div>
        </div>
      </div>
    </div>
  );
};

export default connect(mapStateToProps, mapDispatchToProps)(Settings);
