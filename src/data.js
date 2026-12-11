export function getSubmissionStatus(assignment, submission) {
  if (submission?.marksAwarded !== null && submission?.marksAwarded !== undefined) return 'Evaluated';
  if (submission) return 'Submitted';
  return new Date(assignment.deadline) < new Date() ? 'Overdue' : 'Pending';
}

export function formatDate(value, options = { dateStyle: 'medium', timeStyle: 'short' }) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value));
}

export function getInitials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}
