import { useModalContext } from "@/context/modal-context";
import { cn } from "cn";
import { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";

type IModal = {
  subtitleClass: string;
  titleClass: string;
  headerClass: string;
  wrapperClass: string;
  id: string;
  icon: ReactNode;
  title: string;
  subtitle: string;
  children: ReactNode;
};

const ModalWrapper = ({
  id,
  icon,
  title,
  subtitle,
  titleClass,
  subtitleClass,
  children,
  headerClass,
  wrapperClass,
}: Partial<IModal>) => {
  const { closeModal, isOpen } = useModalContext();

  return (
    <div>
      <Dialog
        open={isOpen[String(id)]}
        onOpenChange={(isOpen: boolean) => !isOpen && closeModal(String(id))}
      >
        <DialogContent
          className={cn("border-0! bg-white px-0 sm:max-w-100.5", wrapperClass)}
        >
          {icon}

          <DialogHeader
            className={cn("border-b border-Line pb-4 px-4", headerClass)}
          >
            <DialogTitle className={titleClass}>{title}</DialogTitle>
            <DialogDescription className={subtitleClass}>
              {subtitle}
            </DialogDescription>
          </DialogHeader>

          <div className="px-4">{children}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ModalWrapper;
