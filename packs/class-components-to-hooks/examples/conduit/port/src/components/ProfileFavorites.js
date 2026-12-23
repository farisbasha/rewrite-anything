import { Profile, mapStateToProps } from './Profile';
import React from 'react';
import { Link } from 'react-router-dom';
import agent from '../agent';
import { connect } from 'react-redux';
import {
  PROFILE_PAGE_LOADED,
  PROFILE_PAGE_UNLOADED
} from '../constants/actionTypes';

const mapDispatchToProps = dispatch => ({
  onLoad: (pager, payload) =>
    dispatch({ type: PROFILE_PAGE_LOADED, pager, payload }),
  onUnload: () =>
    dispatch({ type: PROFILE_PAGE_UNLOADED })
});

// The overrides of `class ProfileFavorites extends Profile`, passed to Profile as props.
const FavoritesTabs = props => (
  <ul className="nav nav-pills outline-active">
    <li className="nav-item">
      <Link
        className="nav-link"
        to={`/@${props.username}`}>
        My Articles
      </Link>
    </li>

    <li className="nav-item">
      <Link
        className="nav-link active"
        to={`/@${props.username}/favorites`}>
        Favorited Articles
      </Link>
    </li>
  </ul>
);

const loadFavorites = props => {
  props.onLoad(page => agent.Articles.favoritedBy(props.match.params.username, page), Promise.all([
    agent.Profile.get(props.match.params.username),
    agent.Articles.favoritedBy(props.match.params.username)
  ]));
};

const ProfileFavorites = props => (
  <Profile {...props} load={loadFavorites} Tabs={FavoritesTabs} />
);

export default connect(mapStateToProps, mapDispatchToProps)(ProfileFavorites);
