import { AuthUserDataType } from "@/types/auth";
import Logout from "../logout/logout";
import { UserInitialsAvatar } from "../ui/screens-uis";

const UserCard = ({ userData }: { userData?: AuthUserDataType }) => {
  return (
    <section className="space-y-5">
      <article className="">
        <div className="mb-4 flex items-center justify-between gap-2">
          <UserInitialsAvatar name={userData?.displayName ?? "Admin"} />
          <div>
            <h5 className="font-medium">{userData?.displayName}</h5>
            <small className="text-grey-400">{userData?.email}</small>
          </div>
        </div>

        {/* <Button link href="/settings" className="outline-btn w-full">
          Edit Profile
        </Button> */}
      </article>

      <Logout />
    </section>
  );
};

export default UserCard;
