export interface CheckAndReassignUserResult {
  assignedUserId: string | null;
  groupUserId: string | null;
  shouldReassign: boolean;
  previousUserId: string | null;
}

