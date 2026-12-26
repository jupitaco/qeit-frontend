import { cn } from "cn";
import React, { ReactNode } from "react";
import Button from "../button";
import { DialogClose, DialogFooter } from "./dialog";
import ModalWrapper from "./modal-wrapper";

interface IRejecrOrder {
  id: string;
  action?: () => void;
  btnMainClass?: string;
  btnSecClass?: string;
  title: string;
  subTitle?: string;
  headerClass?: string;
  actionTitle: string | ReactNode;
  icon?: ReactNode;
  closeTitle?: string;
  iconClassName?: string;
  containerClassName?: string;
  loading?: boolean;
  subtitleClass?: string;
  titleClass?: string;
}

const ActionModals: React.FC<IRejecrOrder> = ({
  id,
  action,
  btnMainClass,
  btnSecClass,
  title,
  subTitle,
  actionTitle,
  icon,
  closeTitle,
  iconClassName,
  headerClass,
  loading,
  titleClass,
}) => {
  return (
    <ModalWrapper
      id={id}
      icon={<div className={`${iconClassName}`}>{icon}</div>}
      title={title}
      subtitle={String(subTitle)}
      headerClass={cn(headerClass, "border-0! justify-center items-center")}
      subtitleClass={"font-normal text-center"}
      titleClass={titleClass}
      wrapperClass="rounded-[20px] sm:max-w-[600px]!"
    >
      <DialogFooter>
        <article className="mt-5 flex justify-end gap-3">
          <DialogClose className={cn("btn outline-btn", btnSecClass)}>
            {closeTitle ?? "Cancel"}
          </DialogClose>

          <Button
            className={cn("pry-alt-btn", btnMainClass)}
            type="button"
            onClick={action}
            loading={loading}
          >
            {actionTitle}
          </Button>
        </article>
      </DialogFooter>
    </ModalWrapper>
  );
};

export default ActionModals;
