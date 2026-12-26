"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

const GoBackBtn = ({
  onPress,
  className,
}: {
  onPress?: () => void;
  className?: string;
}) => {
  const { back } = useRouter();
  return (
    <button
      onClick={() => (onPress ? onPress() : back())}
      className={`${className} flex items-center gap-2 text-sm text-black hover:bg-primary-25 w-fit rounded-xl p-2 hover:text-primary`}
    >
      <ChevronLeft /> Go Back
    </button>
  );
};
export default GoBackBtn;
