"use client";
import { PeopleView } from "@/components/people-view";

/** Users: everyone with an account, their workspace role and status; create a user and send the invitation. */
export default function UsersPage() {
  return <PeopleView part="users" />;
}
