"use client"

import type { FormEventHandler, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"

interface SettingsCardFormProps {
  id: string
  title: string
  description: string
  onSubmit: FormEventHandler<HTMLFormElement>
  isSubmitting: boolean
  isDirty: boolean
  className?: string
  children: ReactNode
}

export function SettingsCardForm({
  id,
  title,
  description,
  onSubmit,
  isSubmitting,
  isDirty,
  className,
  children,
}: SettingsCardFormProps) {
  return (
    <Card className={cn("pb-0", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form id={id} onSubmit={onSubmit}>
          <FieldGroup>{children}</FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="bg-sidebar flex items-center justify-end rounded-b-xl border-t py-4!">
        <Button type="submit" form={id} size="sm" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <Spinner />} Save
        </Button>
      </CardFooter>
    </Card>
  )
}
