import { adminSupabase, newAuthClient } from "../db/supabase.js";
import { AppError } from "../errors.js";
import { checkPassword, studentEmail } from "./auth.service.js";
import { minutesPlayedToday } from "./battles.service.js";

// The settings page (Dec 9, 2026): every user can change their password;
// teachers and parents change their email, students their username. Every
// change asks for the current password first.

const USERNAME = /^[a-z0-9_]{3,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function loginEmail(userId) {
  const { data, error } = await adminSupabase.auth.admin.getUserById(userId);
  if (error || !data?.user?.email) {
    throw new AppError(500, "server_error", "Something went wrong");
  }
  return data.user.email;
}

// 401 wrong_password unless the password signs this user in.
async function checkCurrentPassword(userId, password) {
  if (typeof password !== "string" || !password) {
    throw new AppError(400, "missing_field", "current_password is required");
  }
  const email = await loginEmail(userId);
  const { data, error } = await newAuthClient().auth.signInWithPassword({
    email,
    password
  });
  if (error || data?.user?.id !== userId) {
    throw new AppError(401, "wrong_password", "Your current password is wrong");
  }
}

function authUpdateError(error) {
  if (/already|registered|exists/i.test(error.message ?? "")) {
    return new AppError(409, "account_exists", "That email is already used");
  }
  console.error(error);
  return new AppError(500, "server_error", "Something went wrong");
}

export async function getAccount(user) {
  const account = {
    role: user.role,
    display_name: user.displayName
  };
  if (user.role === "STUDENT") {
    const [studentResult, settingsResult] = await Promise.all([
      adminSupabase
        .from("students")
        .select("username, minutes_played_today, last_played_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      adminSupabase
        .from("game_settings")
        .select("daily_time_limit_min")
        .eq("student_id", user.id)
        .maybeSingle()
    ]);
    if (studentResult.error) throw studentResult.error;
    if (settingsResult.error) throw settingsResult.error;
    if (!studentResult.data) throw new AppError(404, "student_not_found");
    return {
      ...account,
      username: studentResult.data.username,
      daily_time_limit_min: settingsResult.data?.daily_time_limit_min ?? null,
      minutes_played_today: minutesPlayedToday(studentResult.data)
    };
  }
  return { ...account, email: await loginEmail(user.id) };
}

export async function changePassword(user, currentPassword, newPassword) {
  if (typeof newPassword !== "string") {
    throw new AppError(400, "missing_field", "new_password is required");
  }
  checkPassword(newPassword);
  await checkCurrentPassword(user.id, currentPassword);
  const { error } = await adminSupabase.auth.admin.updateUserById(user.id, {
    password: newPassword
  });
  if (error) throw authUpdateError(error);
  return { ok: true };
}

export async function changeEmail(user, currentPassword, rawEmail) {
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!EMAIL.test(email)) {
    throw new AppError(400, "invalid_email", "Enter a valid email address");
  }
  await checkCurrentPassword(user.id, currentPassword);
  const { error } = await adminSupabase.auth.admin.updateUserById(user.id, {
    email,
    email_confirm: true
  });
  if (error) throw authUpdateError(error);
  const { error: profileError } = await adminSupabase
    .from("users")
    .update({ email })
    .eq("user_id", user.id);
  if (profileError) throw profileError;
  return { email };
}

// The username is the student's login: their sign-in email is built from it,
// so both change together. If the login can't be changed, the username is put
// back so the two never disagree.
export async function changeUsername(user, currentPassword, rawUsername) {
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
  if (!USERNAME.test(username)) {
    throw new AppError(
      400,
      "invalid_username",
      "Usernames are 3-20 letters, numbers or _"
    );
  }
  await checkCurrentPassword(user.id, currentPassword);

  const { data: student, error: readError } = await adminSupabase
    .from("students")
    .select("username")
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) throw readError;
  if (!student) throw new AppError(404, "student_not_found");
  if (student.username === username) return { username };

  const { error: updateError } = await adminSupabase
    .from("students")
    .update({ username })
    .eq("user_id", user.id);
  if (updateError) {
    if (updateError.code === "23505") {
      throw new AppError(409, "username_taken", "That username is taken");
    }
    throw updateError;
  }

  const { error: authError } = await adminSupabase.auth.admin.updateUserById(
    user.id,
    { email: studentEmail(username), email_confirm: true }
  );
  if (authError) {
    await adminSupabase
      .from("students")
      .update({ username: student.username })
      .eq("user_id", user.id);
    if (/already|registered|exists/i.test(authError.message ?? "")) {
      throw new AppError(409, "username_taken", "That username is taken");
    }
    console.error(authError);
    throw new AppError(500, "server_error", "Something went wrong");
  }
  return { username };
}
