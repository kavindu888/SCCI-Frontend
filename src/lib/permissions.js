// Must match, character for character, the strings in the API (membership-api-dotnet/Services/TokenService.cs)
// (the JWT `permissions` claim). If they drift, actions silently show/hide wrong.
export const PERMISSIONS = Object.freeze({
  // Administrator only: Admin Settings and user accounts.
  Admin: {
    Settings: 'Permission:Admin.Settings',
    Users: 'Permission:Admin.Users',
  },
  Participant: {
    Register: 'Permission:Membership.Participant.Register',
    View: 'Permission:Membership.Participant.View',
    Search: 'Permission:Membership.Participant.Search',
  },
  BusinessProfile: {
    Register: 'Permission:Membership.BusinessProfile.Register',
    AddBankAccount: 'Permission:Membership.BusinessProfile.AddBankAccount',
    RecordCompliance: 'Permission:Membership.BusinessProfile.RecordCompliance',
  },
  Representative: { Add: 'Permission:Membership.Representative.Add' },
  Wing: { Enroll: 'Permission:Membership.Wing.Enroll' },
  Application: {
    Create: 'Permission:Membership.Application.Create',
    View: 'Permission:Membership.Application.View',
    AttachDocument: 'Permission:Membership.Application.AttachDocument',
    AddReason: 'Permission:Membership.Application.AddReason',
    NominateProposer: 'Permission:Membership.Application.NominateProposer',
    Submit: 'Permission:Membership.Application.Submit',
    RecordEligibility: 'Permission:Membership.Application.RecordEligibility',
    RecordApproval: 'Permission:Membership.Application.RecordApproval',
    Approve: 'Permission:Membership.Application.Approve',
  },
  Member: {
    View: 'Permission:Membership.Member.View',
    ViewArrears: 'Permission:Membership.Member.ViewArrears',
    SchedulePayment: 'Permission:Membership.Member.SchedulePayment',
    RecordPayment: 'Permission:Membership.Member.RecordPayment',
    Close: 'Permission:Membership.Member.Close',
    Reopen: 'Permission:Membership.Member.Reopen',
    ChangeRole: 'Permission:Membership.Member.ChangeRole',
  },
  Rating: {
    Manage: 'Permission:Membership.Rating.Manage',
  },
  ChamberRole: {
    View: 'Permission:Membership.ChamberRole.View',
    Manage: 'Permission:Membership.ChamberRole.Manage',
  },
  TrainingProgramme: {
    View: 'Permission:Membership.TrainingProgramme.View',
    Manage: 'Permission:Membership.TrainingProgramme.Manage',
  },
  LobbyingActivity: {
    View: 'Permission:Membership.LobbyingActivity.View',
    Manage: 'Permission:Membership.LobbyingActivity.Manage',
  },
  ProjectAndEvent: {
    View: 'Permission:Membership.ProjectAndEvent.View',
    Manage: 'Permission:Membership.ProjectAndEvent.Manage',
  },
  ForeignTour: {
    View: 'Permission:Membership.ForeignTour.View',
    Manage: 'Permission:Membership.ForeignTour.Manage',
  },
  ConsultationAssignment: {
    View: 'Permission:Membership.ConsultationAssignment.View',
    Manage: 'Permission:Membership.ConsultationAssignment.Manage',
  },
  JobBank: {
    View: 'Permission:Membership.JobBank.View',
    Manage: 'Permission:Membership.JobBank.Manage',
  },
});

export function hasPermission(user, permission) {
  return Boolean(user?.permissions?.includes(permission));
}

export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SuperAdmin',
  ADMIN: 'Admin',
  CHAMBER_EXECUTIVE: 'ChamberExecutive',
  FINANCE_OFFICER: 'FinanceOfficer',
  REGULAR_MEMBER: 'RegularMember',
});

export function hasRole(user, ...roles) {
  if (!user) return false;
  const userRoles = [user.role, ...(Array.isArray(user.roles) ? user.roles : [])]
    .filter(Boolean)
    .map((r) => r.toLowerCase());

  // SuperAdmin and Admin have unrestricted access across modules
  if (userRoles.includes('superadmin') || userRoles.includes('admin')) {
    return true;
  }

  const flattenedTargets = roles.flat().filter(Boolean).map((r) => r.toLowerCase());
  return flattenedTargets.some((target) => userRoles.includes(target));
}
