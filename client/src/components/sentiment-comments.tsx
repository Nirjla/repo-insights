
import { useState } from "react"
import { ThumbsDown, ThumbsUp } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card"
import { Input } from "./ui/input"
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs"

// Sample comments data
const comments = [
      {
            id: "1",
            author: "Sarah Johnson",
            avatar: "/placeholder.svg?height=40&width=40",
            initials: "SJ",
            date: "2 days ago",
            content: "The new routing system is amazing! It's so much more intuitive than before. Great job on this release!",
            sentiment: "positive",
            issue: "Feature Request: Improved Routing",
      },
      {
            id: "2",
            author: "Michael Chen",
            avatar: "/placeholder.svg?height=40&width=40",
            initials: "MC",
            date: "3 days ago",
            content: "I'm having some issues with the new API. It's not working as expected in certain edge cases.",
            sentiment: "negative",
            issue: "Bug: API Edge Case Failure",
      },
      {
            id: "3",
            author: "Emily Rodriguez",
            avatar: "/placeholder.svg?height=40&width=40",
            initials: "ER",
            date: "1 week ago",
            content:
                  "The documentation could use some clarification on the new features. Otherwise, it's working fine for my use case.",
            sentiment: "neutral",
            issue: "Documentation Improvement",
      },
      {
            id: "4",
            author: "David Kim",
            avatar: "/placeholder.svg?height=40&width=40",
            initials: "DK",
            date: "2 weeks ago",
            content:
                  "This is a game-changer for our project! The performance improvements are significant and the API is much cleaner.",
            sentiment: "positive",
            issue: "Performance Feedback",
      },
      {
            id: "5",
            author: "Alex Thompson",
            avatar: "/placeholder.svg?height=40&width=40",
            initials: "AT",
            date: "3 weeks ago",
            content:
                  "I've been testing the beta for a while now. It's stable for the most part, but there are some minor inconsistencies in behavior.",
            sentiment: "neutral",
            issue: "Beta Testing Feedback",
      },
]

export function SentimentComments() {
      const [filter, setFilter] = useState("all")
      const [searchTerm, setSearchTerm] = useState("")

      const filteredComments = comments.filter((comment) => {
            const matchesSentiment = filter === "all" || comment.sentiment === filter
            const matchesSearch =
                  comment.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  comment.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  comment.issue.toLowerCase().includes(searchTerm.toLowerCase())
            return matchesSentiment && matchesSearch
      })

      const getSentimentIcon = (sentiment: string) => {
            switch (sentiment) {
                  case "positive":
                        return <ThumbsUp className="h-4 w-4 text-green-500" />
                  case "negative":
                        return <ThumbsDown className="h-4 w-4 text-red-500" />
                  default:
                        return null
            }
      }

      const getSentimentBadge = (sentiment: string) => {
            switch (sentiment) {
                  case "positive":
                        return <Badge className="bg-green-500">Positive</Badge>
                  case "neutral":
                        return <Badge className="bg-blue-500">Neutral</Badge>
                  case "negative":
                        return <Badge className="bg-red-500">Negative</Badge>
                  default:
                        return null
            }
      }

      return (
            <div className="space-y-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <Tabs defaultValue="all" onValueChange={setFilter} className="w-full sm:w-auto">
                              <TabsList>
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="positive">Positive</TabsTrigger>
                                    <TabsTrigger value="neutral">Neutral</TabsTrigger>
                                    <TabsTrigger value="negative">Negative</TabsTrigger>
                              </TabsList>
                        </Tabs>
                        <div className="relative w-full sm:w-64">
                              <Input
                                    placeholder="Search comments..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full"
                              />
                        </div>
                  </div>

                  {filteredComments.length > 0 ? (
                        <div className="space-y-4">
                              {filteredComments.map((comment) => (
                                    <Card key={comment.id}>
                                          <CardHeader className="pb-2">
                                                <div className="flex items-start justify-between">
                                                      <div className="flex items-start gap-2">
                                                            <Avatar className="h-10 w-10">
                                                                  <AvatarImage src={comment.avatar} alt={comment.author} />
                                                                  <AvatarFallback>{comment.initials}</AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                  <CardTitle className="text-base">{comment.author}</CardTitle>
                                                                  <CardDescription className="text-xs">
                                                                        {comment.date} on "{comment.issue}"
                                                                  </CardDescription>
                                                            </div>
                                                      </div>
                                                      {getSentimentBadge(comment.sentiment)}
                                                </div>
                                          </CardHeader>
                                          <CardContent className="pb-2">
                                                <p className="text-sm">{comment.content}</p>
                                          </CardContent>
                                          <CardFooter className="flex justify-between pt-2">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                      {getSentimentIcon(comment.sentiment)}
                                                      <span>{comment.sentiment.charAt(0).toUpperCase() + comment.sentiment.slice(1)} sentiment</span>
                                                </div>
                                                <Button variant="ghost" size="sm">
                                                      View Issue
                                                </Button>
                                          </CardFooter>
                                    </Card>
                              ))}
                        </div>
                  ) : (
                        <Card className="flex flex-col items-center justify-center p-8 text-center">
                              <div className="rounded-full bg-muted p-3">
                                    <ThumbsUp className="h-8 w-8 text-muted-foreground" />
                              </div>
                              <h3 className="mt-4 text-lg font-medium">No comments found</h3>
                              <p className="mt-2 text-sm text-muted-foreground">
                                    Try adjusting your search or filter to find what you're looking for.
                              </p>
                              <Button
                                    variant="outline"
                                    className="mt-4"
                                    onClick={() => {
                                          setFilter("all")
                                          setSearchTerm("")
                                    }}
                              >
                                    Reset Filters
                              </Button>
                        </Card>
                  )}
            </div>
      )
}

