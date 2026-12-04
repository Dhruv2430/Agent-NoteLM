import React from "react";
import type { Metadata } from "next";
import { NotebookShelf } from "@/components/notebook-shelf/notebook-shelf";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Notebook Shelf | Inkfolio",
  description: "Browse and organize your Inkfolio notebooks.",
};

export default async function NotebooksPage() {
  const user = await requireUser("/sign-in?next=/notebooks");

  return (
    <NotebookShelf
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      }}
    />
  );
}
