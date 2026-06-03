export const initialState = {
  authToken: null,
  user: null,
  projects: [],
  issues: [],
  comments: [],
  analytics: {}
};

export const appReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      return { ...state, authToken: action.payload.token, user: action.payload.user };
    case 'LOGOUT':
      return { ...initialState, authToken: null, user: null };
    case 'SET_ANALYTICS':
      return { ...state, analytics: action.payload };
    case 'SET_PROJECTS':
      return { ...state, projects: action.payload };
    case 'SET_ISSUES':
      return { ...state, issues: action.payload };
    default:
      return state;
  }
};
