import React from "react";
import type { Metadata } from "next";
import { NotebookShelf } from "@/components/notebook-shelf/notebook-shelf";
import { requireUser } from "@/lib/auth/session";
import { listUserNotebooks } from "@/lib/notebooks/queries";

export const metadata: Metadata = {
  title: "Notebook Shelf | Inkfolio",
  description: "Browse and organize your Inkfolio notebooks.",
};

export default async function NotebooksPage() {
  const user = await requireUser("/sign-in?next=/notebooks");
  const notebooks = await listUserNotebooks(user.id);

  return (
    <NotebookShelf
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      }}
      initialNotebooks={notebooks}
    />
  );
}
