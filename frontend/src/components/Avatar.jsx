import { API_URL } from "../api";
import { initials } from "../utils";

export default function Avatar({ user, size = 44, className = "" }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };

  if (user.avatar_url) {
    return (
      <img
        className={`avatar avatar-img ${className}`}
        style={style}
        src={`${API_URL}${user.avatar_url}`}
        alt={user.full_name}
      />
    );
  }
  return (
    <div className={`avatar ${className}`} style={style}>
      {initials(user.full_name)}
    </div>
  );
}