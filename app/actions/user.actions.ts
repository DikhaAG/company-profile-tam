"use server";

import { UserService } from "@/lib/services/user.service";
import {
  CreateUserSchema,
  UpdateUserSchema,
} from "@/lib/validators/user.validator";
import { revalidatePath } from "next/cache";
import z from "zod";
import { currentUser } from "@clerk/nextjs/server";
import { UserRole } from "@/generated/prisma";
import { requireAuth } from "@/lib/requireAuth";

export async function createUser(input: z.input<typeof CreateUserSchema>) {
  await requireAuth();

  const data = CreateUserSchema.parse({
    username: input.username,
    email: input.email,
    fullName: input.fullName,
    role: input.role,
  });

  await UserService.create(data);

  revalidatePath("/dashboard/users");
}
export async function getUser() {
  const clerkUser = await currentUser();
  const email = clerkUser?.primaryEmailAddress?.emailAddress;
  if (!email) return null;

  return await UserService.getByEmail(email);
}

export async function getAllUsers() {
  return await UserService.getAll();
}

export async function getUsersByRole(role: UserRole) {
  return await UserService.getManyByRole(role);
}

export async function getUserByUsername(username: string) {
  return await UserService.getByUsername(username);
}

export async function updateUser(
  userId: number,
  input: z.input<typeof UpdateUserSchema>,
) {
  await requireAuth();

  const data = UpdateUserSchema.parse(input);

  await UserService.update(userId, {
    ...data,
  });

  revalidatePath("/dashboard/users");
}

export async function deleteUser(userId: number) {
  await requireAuth();

  await UserService.delete(userId);

  revalidatePath("/dashboard/users");
}
