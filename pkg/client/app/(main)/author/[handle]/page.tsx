import { faker } from "@faker-js/faker"
import { Avatar, AvatarFallback } from "@gorth/primitive/custom/avatar"
import { Badge } from "@gorth/primitive/custom/badge"
import { Card, CardContent } from "@gorth/primitive/default/card"
import { BookOpen, MapPin, Users } from "@gorth/primitive/cores/lucide"
import { ReaderCatalog } from "@/features/reader/catalog"
import { getStringSeed } from "@/utils/formatter"
import { creators } from "@/services/reader"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ handle }, query] = await Promise.all([params, searchParams])
  const seed = getStringSeed(handle)
  faker.seed(seed)
  const author =
    creators.find((value) => value.slug === handle) ??
    creators[seed % creators.length]
  const name = author.slug === handle ? author.name : faker.person.fullName()
  const occupation = faker.person.jobTitle()
  const location = `${faker.location.city()}, ${faker.location.country()}`
  const followers = faker.number.int({ min: 1_200, max: 980_000 })
  const biography = `${name} is a ${occupation.toLowerCase()} known for ${faker.word.words({ count: { min: 3, max: 6 } })}. ${faker.lorem.sentences(2)}`

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <Avatar className="size-20 rounded-xl">
            <AvatarFallback className="rounded-xl text-xl">
              {name
                .split(" ")
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div>
              <h1 className="truncate text-2xl font-bold tracking-tight">
                {name}
              </h1>
              <p className="text-sm text-muted-foreground">@{handle}</p>
            </div>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
              {biography}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{occupation}</Badge>
              <Badge variant="outline">
                <MapPin className="size-3" />
                {location}
              </Badge>
              <Badge variant="outline">
                <Users className="size-3" />
                {followers.toLocaleString("en-US")} followers
              </Badge>
              <Badge variant="outline">
                <BookOpen className="size-3" />
                {faker.number.int({ min: 4, max: 28 })} publications
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
      <ReaderCatalog
        title="Publications"
        description={`Stories written or illustrated by ${name}.`}
        path={`/author/${handle}`}
        params={{ ...query, author: author.id }}
      />
    </div>
  )
}
