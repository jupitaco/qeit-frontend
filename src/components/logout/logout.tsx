"use client";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/modals/dialog";

import { useModalContext } from "@/context/modal-context";
import Button from "../ui/button";
import LogoutBtn from "./logout-btn";

const Logout = () => {
  const { isOpen, closeModal, openModal } = useModalContext();

  return (
    <>
      <Dialog
        open={isOpen["logout"]}
        onOpenChange={(isOpen) => !isOpen && closeModal("logout")}
      >
        <DialogContent className="space-y-3 bg-white sm:max-w-100.5 flex flex-col">
          <DialogHeader className="items-center text-center">
            <DialogTitle className="text-xl font-bold lg:text-2xl">
              Log Out?{" "}
            </DialogTitle>
            <DialogDescription className="">
              Are you sure you want to logout?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <DialogClose className="">
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <LogoutBtn />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Logout;
