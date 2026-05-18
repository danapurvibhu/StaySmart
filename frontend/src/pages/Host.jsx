import React from 'react';

const Host = ({ user }) => {
  return (
    <div style={{ padding: '50px', textAlign: 'center' }}>
      <h1>Welcome to the Hosting Dashboard, {user.name}</h1>
      <p>Soon you will be able to manage your property listings here.</p>
    </div>
  );
};
export default Host;