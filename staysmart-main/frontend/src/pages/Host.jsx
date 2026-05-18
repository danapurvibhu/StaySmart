const Host = ({ user }) => {
  return (
    <div className="app-shell">
      <main className="empty-state">
      <h1>Welcome to the Hosting Dashboard, {user.name}</h1>
      <p>Soon you will be able to manage your property listings here.</p>
      </main>
    </div>
  );
};
export default Host;
