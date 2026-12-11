const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? 'http://localhost:5000/api'
    : 'https://edutrack-student-assignment-portal.onrender.com/api')
).replace(/\/+$/, '');
const AUTH_KEY = 'edutrack-auth';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getAccessToken() {
  const stored = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
  if (!stored) return '';
  try {
    return JSON.parse(stored).token || '';
  } catch {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    return '';
  }
}

export function saveSession(session, remember = true) {
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
  if (!session) return;
  (remember ? localStorage : sessionStorage).setItem(AUTH_KEY, JSON.stringify(session));
}

export function updateSessionUser(user) {
  const storage = localStorage.getItem(AUTH_KEY) ? localStorage : sessionStorage;
  const stored = storage.getItem(AUTH_KEY);
  if (!stored) throw new ApiError('Your session has expired. Please sign in again.', 401);
  storage.setItem(AUTH_KEY, JSON.stringify({ ...JSON.parse(stored), user }));
}

async function request(path, { method = 'GET', body, authenticated = true } = {}) {
  const headers = {};
  const token = authenticated ? getAccessToken() : '';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown network error.';
    throw new ApiError(`Unable to reach the EduTrack API at ${API_BASE_URL}. Check that the backend is running and allows this frontend origin through CORS. ${detail}`);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(result.error || `Request failed with HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}.`, response.status);
  return result;
}

export function login(credentials) {
  return request('/auth/login', { method: 'POST', body: credentials, authenticated: false });
}

export function registerAccount(account) {
  return request('/auth/register', { method: 'POST', body: account, authenticated: false });
}

export async function fetchCurrentUser() {
  return (await request('/auth/me')).user;
}

export async function updateCurrentUser(profile) {
  return (await request('/auth/me', { method: 'PATCH', body: profile })).user;
}

export async function listAssignments(query = {}) {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
  const suffix = params.size ? `?${params}` : '';
  return (await request(`/assignments${suffix}`)).assignments.map(normalizeAssignment);
}

export async function getAssignment(id) {
  return normalizeAssignment((await request(`/assignments/${id}`)).assignment);
}

export async function createAssignment(formData) {
  return normalizeAssignment((await request('/assignments', { method: 'POST', body: formData })).assignment);
}

export async function updateAssignment(id, formData) {
  return normalizeAssignment((await request(`/assignments/${id}`, { method: 'PATCH', body: formData })).assignment);
}

export async function deleteAssignment(id) {
  return request(`/assignments/${id}`, { method: 'DELETE' });
}

export async function listSubmissions(query = {}) {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
  const suffix = params.size ? `?${params}` : '';
  return (await request(`/submissions${suffix}`)).submissions.map(normalizeSubmission);
}

export async function createSubmission(formData) {
  const submission = (await request('/submissions', { method: 'POST', body: formData })).submission;
  return normalizeSubmission(submission);
}

export async function saveEvaluation(submissionId, evaluation) {
  return (await request(`/evaluations/${submissionId}`, {
    method: 'POST',
    body: { marksAwarded: evaluation.marksAwarded, feedback: evaluation.feedback },
  })).evaluation;
}

export async function listStudents() {
  return (await request('/users/students')).students.map((student) => ({ ...student, id: student._id }));
}

export async function listAnnouncements() {
  return (await request('/announcements')).announcements.map((announcement) => ({
    ...announcement,
    id: announcement._id,
    author: announcement.author?.name || 'Faculty',
  }));
}

export async function createAnnouncement(announcement) {
  const result = (await request('/announcements', { method: 'POST', body: announcement })).announcement;
  return { ...result, id: result._id, author: result.author?.name || 'Faculty' };
}

export async function downloadFile(path, fileName) {
  const headers = {};
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown network error.';
    throw new ApiError(`Unable to download the file from ${API_BASE_URL}: ${detail}`);
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new ApiError(result.error || `Download failed with status ${response.status}.`, response.status);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function normalizeAssignment(assignment) {
  return {
    ...assignment,
    id: assignment._id || assignment.id,
    marks: assignment.maxMarks ?? assignment.marks,
    target: assignment.targetYear || assignment.target || 'All years',
    createdBy: assignment.faculty?.name || assignment.createdBy || '',
    attachment: assignment.attachment?.fileName ? {
      name: assignment.attachment.fileName,
      url: `/assignments/${assignment._id || assignment.id}/attachment`,
    } : '',
  };
}

export function normalizeSubmission(submission) {
  const assignment = submission.assignment && typeof submission.assignment === 'object'
    ? normalizeAssignment(submission.assignment)
    : null;
  const student = submission.student && typeof submission.student === 'object'
    ? { ...submission.student, id: submission.student._id || submission.student.id }
    : null;
  const evaluation = submission.evaluation && typeof submission.evaluation === 'object' ? submission.evaluation : null;
  return {
    ...submission,
    id: submission._id || submission.id,
    assignmentId: assignment?.id || submission.assignment,
    studentId: student?.id || submission.student,
    assignment,
    student,
    submittedAt: submission.submittedAt,
    marksAwarded: evaluation?.marksAwarded ?? null,
    feedback: evaluation?.feedback || '',
    fileData: `/submissions/${submission._id || submission.id}/file`,
  };
}
