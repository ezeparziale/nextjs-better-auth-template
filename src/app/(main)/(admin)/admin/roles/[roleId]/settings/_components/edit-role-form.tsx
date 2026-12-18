"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { authClient } from "@/lib/auth/auth-client"
import { ROLE_KEY_EXAMPLE } from "@/lib/auth/rbac-patterns"
import type { SystemProtectionMode } from "@/lib/auth/rbac-plugin/system-protection"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { editRoleSchema } from "../../../_components/schemas"

type FormData = z.infer<typeof editRoleSchema>

type Role = {
  id: string
  name: string
  key: string
  description?: string
  isActive: boolean
  assignOnJoin: boolean
  isSystem?: boolean
}

export default function EditRoleForm({
  role,
  systemProtectionMode,
}: {
  role: Role
  systemProtectionMode: SystemProtectionMode
}) {
  const router = useRouter()

  const canEditMetadata =
    !role.isSystem || systemProtectionMode === "allow_metadata_edit"

  const form = useForm<FormData>({
    resolver: zodResolver(editRoleSchema),
    defaultValues: {
      name: role.name,
      key: role.key,
      description: role.description,
      isActive: role.isActive,
      assignOnJoin: role.assignOnJoin,
    },
  })

  async function onSubmit(values: FormData) {
    try {
      const { data, error } = await authClient.rbac.updateRole({
        id: role.id,
        name: values.name,
        key: values.key,
        description: values.description,
        isActive: values.isActive,
        assignOnJoin: values.assignOnJoin,
      })

      if (error) {
        if (
          error.code === "EMPTY_ROLE_KEY" ||
          error.code === "INVALID_ROLE_KEY_LENGTH" ||
          error.code === "INVALID_ROLE_KEY_FORMAT"
        ) {
          form.setError("key", {
            type: "custom",
            message: error.message,
          })
        }
        toast.error(error.message || "Failed to update role")
      } else {
        if (data.role) {
          toast.success(`Role ${data.role?.key ?? ""} updated successfully`)
          form.reset({
            name: data.role.name,
            key: data.role.key,
            description: data.role.description,
            isActive: data.role.isActive,
            assignOnJoin: data.role.assignOnJoin,
          })
        }

        router.refresh()
      }
    } catch {
      toast.error("Something went wrong")
    }
  }

  const { isSubmitting, isDirty } = form.formState

  return (
    <Card>
      <CardContent>
        <form id="form-edit-user" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="w-full md:w-2/3">
            <div className="flex items-start gap-x-4">
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <Input
                      {...field}
                      id={field.name}
                      placeholder="e.g. Create posts"
                      disabled={isSubmitting || !canEditMetadata}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <div>
                <Controller
                  name="isActive"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Active</FieldLabel>
                      <div className="flex h-10 items-center">
                        <Switch
                          id={field.name}
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          aria-label="Role active status"
                          disabled={isSubmitting || role.isSystem}
                        />
                      </div>
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            </div>
            <Controller
              name="key"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Key</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    placeholder={`e.g. ${ROLE_KEY_EXAMPLE}`}
                    disabled={isSubmitting || role.isSystem}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                  <Textarea
                    {...field}
                    id={field.name}
                    placeholder="e.g. A user who is allowed to create a post"
                    disabled={isSubmitting || !canEditMetadata}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="assignOnJoin"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Assign to new members</FieldLabel>
                  <div className="flex h-10 items-center gap-x-2">
                    <Switch
                      id={field.name}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-label="Auto-assign this role to new users on sign-up"
                      disabled={isSubmitting || role.isSystem}
                    />
                    <span className="text-muted-foreground text-sm">
                      New users get this role automatically on sign-up
                    </span>
                  </div>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <div className="mt-6 flex flex-col gap-4 md:flex-row">
              <Button
                type="submit"
                form="form-edit-user"
                className="w-full md:w-32"
                disabled={isSubmitting || !isDirty}
                size="sm"
              >
                {isSubmitting && <Spinner />} Save
              </Button>
              <Button size="sm" className="w-full md:w-32" variant="outline" asChild>
                <Link href="/admin/roles">Cancel</Link>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
