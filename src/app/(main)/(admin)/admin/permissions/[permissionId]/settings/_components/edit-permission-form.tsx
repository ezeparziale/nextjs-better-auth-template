"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { authClient } from "@/lib/auth/auth-client"
import { PERMISSION_KEY_EXAMPLE } from "@/lib/auth/rbac-patterns"
import type { SystemProtectionMode } from "@/lib/auth/rbac-plugin/system-protection"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { editPermissionSchema } from "../../../_components/schemas"

type FormData = z.infer<typeof editPermissionSchema>

type Permission = {
  id: string
  name: string
  key: string
  description?: string
  isActive: boolean
  isSystem?: boolean
}

export default function EditPermissionForm({
  permission,
  systemProtectionMode,
}: {
  permission: Permission
  systemProtectionMode: SystemProtectionMode
}) {
  const router = useRouter()

  const canEditMetadata =
    !permission.isSystem || systemProtectionMode === "allow_metadata_edit"

  const form = useForm<FormData>({
    resolver: zodResolver(editPermissionSchema),
    defaultValues: {
      name: permission.name,
      key: permission.key,
      description: permission.description,
      isActive: permission.isActive,
    },
  })

  async function onSubmit(values: FormData) {
    try {
      const { data, error } = await authClient.rbac.updatePermission({
        id: permission.id,
        name: values.name,
        key: values.key,
        description: values.description,
        isActive: values.isActive,
      })

      if (error) {
        if (
          error.code === "EMPTY_PERMISSION_KEY" ||
          error.code === "INVALID_PERMISSION_KEY_LENGTH" ||
          error.code === "INVALID_PERMISSION_KEY_FORMAT"
        ) {
          form.setError("key", {
            type: "custom",
            message: error.message,
          })
        }
        toast.error(error.message || "Failed to update permission")
      } else {
        if (data.permission) {
          toast.success(`Permission ${data.permission?.key ?? ""} updated successfully`)
          form.reset({
            name: data.permission.name,
            key: data.permission.key,
            description: data.permission.description,
            isActive: data.permission.isActive,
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
                          aria-label="Permission active status"
                          disabled={isSubmitting || permission.isSystem}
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
                    placeholder={`feature.action e.g. ${PERMISSION_KEY_EXAMPLE}`}
                    disabled={isSubmitting || permission.isSystem}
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
                <Link href="/admin/permissions">Cancel</Link>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
