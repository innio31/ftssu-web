// Client-side mirror of ftssu/api/leadership_permissions.php and
// theft_permissions.php. This only controls what's SHOWN in the UI --
// every endpoint re-checks permissions server-side regardless, so a
// mismatch here is a UX bug, never a security hole.

export const LEADERSHIP_COMMAND = 'UPPER ROOM';
export const LEADERSHIP_UNCONDITIONAL_ROLES = [
    'Gulf Charlie', 'Alpha Gulf Charlie', 'Gulf Serial', 'Alpha Gulf Serial', 'Admin',
];

// Any member whose role isn't the plain 'Member' rank is theft-module
// staff (mirrors theft_is_staff() server-side).
export function isTheftStaff(member) {
    return !!member && member.role !== 'Member';
}

// NOTE: the server-side rule for 'IT Admin' also requires being the
// currently-active OC IT (checked against department_heads), which
// this client-side helper can't see without an extra API call. Pages
// that need the precise answer should call api.getDepartmentHeads()
// and check membership there; this helper is only used to decide
// whether to show full-control-only buttons optimistically, and the
// backend has the final word.
export function hasLeadershipFullControlOptimistic(member) {
    if (!member) return false;
    if ((member.command || '').toUpperCase() !== LEADERSHIP_COMMAND) return false;
    if (LEADERSHIP_UNCONDITIONAL_ROLES.includes(member.role)) return true;
    return member.role === 'IT Admin'; // optimistic -- server confirms active OC IT
}

export function isGulfSerial(member) {
    return !!member && ['Gulf Serial', 'Alpha Gulf Serial'].includes(member.role);
}

export const INCIDENT_STATUSES = [
    { value: 'reported', label: 'Reported', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'searching', label: 'Searching', color: 'bg-blue-100 text-blue-800' },
    { value: 'recovered', label: 'Recovered', color: 'bg-green-100 text-green-800' },
    { value: 'not_recovered', label: 'Not recovered', color: 'bg-gray-200 text-gray-700' },
    { value: 'closed', label: 'Closed', color: 'bg-gray-100 text-gray-500' },
];

export function statusMeta(status) {
    return INCIDENT_STATUSES.find((s) => s.value === status) || INCIDENT_STATUSES[0];
}
