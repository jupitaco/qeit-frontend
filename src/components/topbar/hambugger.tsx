"use client";
import { MOBILE_SIDEBAR_ID } from "@/components/sidebar/sidebar-wrapper";
import { useModalContext } from "@/context/modal-context";

const bar =
  "absolute left-0 block h-0.75 w-7.5 rounded-full bg-primary transition-all duration-300 ease-in-out z-20";

const Hambugger = () => {
  const { isOpen, openModal, closeModal } = useModalContext();

  const toggleId = MOBILE_SIDEBAR_ID;
  const toggle = isOpen[toggleId];

  return (
    <div
      onClick={() => (toggle ? closeModal(toggleId) : openModal(toggleId))}
      id="navbar"
      className="relative h-4.5 w-7.5 cursor-pointer"
    >
      <span className={`${bar} ${toggle ? "top-1.75 rotate-135" : "top-0"}`} />
      <span
        className={`${bar} top-1.75 ${toggle ? "opacity-0" : "opacity-100"}`}
      />
      <span
        className={`${bar} ${toggle ? "top-1.75 -rotate-135" : "top-3.75"}`}
      />
    </div>
  );
};

export default Hambugger;
