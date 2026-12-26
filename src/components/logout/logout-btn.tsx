"use client";
import { useModalContext } from "@/context/modal-context";
import { showErrorToast, showSuccessToast } from "@/lib/toast";
import { logoutAction } from "@/services/actions/auth.action";
import { useState } from "react";
import Button from "../ui/button";

const LogoutBtn = () => {
  const [loading, setLoading] = useState(false);
  const { closeModal } = useModalContext();

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logoutAction();
      localStorage.clear();
      showSuccessToast("Logout Successfull");
      closeModal("logout");
    } catch (error) {
      console.log(error);
      showErrorToast("Error while logging out");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="danger"
      onClick={handleLogout}
      isLoading={loading}
    >
      Logout
    </Button>
  );
};

export default LogoutBtn;
