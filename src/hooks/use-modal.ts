"use client";
import { useState } from "react";
export const useModal = () => {
  const [isOpen, setIsOpen] = useState<{ [key: string]: boolean }>({});
  const [itemId, setItemId] = useState<string>("");
  const [getData, setGetData] = useState({});

  const openModal = (id: string) => {
    setIsOpen((prev) => ({ ...prev, [id]: true }));
    setItemId(id);
  };

  const closeModal = (id: string) => {
    setIsOpen((prev) => ({ ...prev, [id]: false }));
  };

  return {
    setItemId,
    itemId,
    isOpen,
    openModal,
    closeModal,
    getData,
    setGetData,
  };
};
