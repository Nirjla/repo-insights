
import { useParams } from "react-router"
import { MessageSquare, ThumbsDown, ThumbsUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SentimentChart } from "@/components/sentiment-chart"
import { SentimentComments } from "@/components/sentiment-comments"

export default function RepositorySentiment() {
      const { id } = useParams<{ id: string }>()

      // In a real app, this would be fetched from an API
      const repository = {
            id,
            name: "next.js",
            owner: "vercel",
            description: "The React Framework for the Web",
            sentiment: {
                  overall: "positive",
                  positive: 67,
                  neutral: 23,
                  negative: 10,
            },
            issues: {
                  total: 26250,
                  open: 1250,
                  closed: 25000,
            },
            comments: {
                  total: 52500,
                  lastWeek: 1250,
            },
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
            <div className="flex flex-col gap-6 p-6">
                  <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                              <h1 className="text-3xl font-bold tracking-tight">
                                    {repository.owner}/{repository.name}
                              </h1>
                              {getSentimentBadge(repository.sentiment.overall)}
                        </div>
                        <p className="text-muted-foreground">{repository.description}</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Positive Sentiment</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className="text-3xl font-bold text-green-500">{repository.sentiment.positive}%</div>
                                          <ThumbsUp className="h-5 w-5 text-green-500" />
                                    </div>
                              </CardContent>
                        </Card>
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Neutral Sentiment</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className="text-3xl font-bold text-blue-500">{repository.sentiment.neutral}%</div>
                                          <MessageSquare className="h-5 w-5 text-blue-500" />
                                    </div>
                              </CardContent>
                        </Card>
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Negative Sentiment</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className="text-3xl font-bold text-red-500">{repository.sentiment.negative}%</div>
                                          <ThumbsDown className="h-5 w-5 text-red-500" />
                                    </div>
                              </CardContent>
                        </Card>
                  </div>

                  <Card>
                        <CardHeader>
                              <CardTitle>Sentiment Trend</CardTitle>
                              <CardDescription>Repository sentiment trend over the last 30 days</CardDescription>
                        </CardHeader>
                        <CardContent>
                              <SentimentChart />
                        </CardContent>
                  </Card>

                  <Tabs defaultValue="comments">
                        <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="comments">Recent Comments</TabsTrigger>
                              <TabsTrigger value="issues">Issues by Sentiment</TabsTrigger>
                        </TabsList>
                        <TabsContent value="comments" className="mt-4">
                              <SentimentComments />
                        </TabsContent>
                        <TabsContent value="issues" className="mt-4">
                              <div className="grid gap-4 md:grid-cols-3">
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <ThumbsUp className="h-5 w-5 text-green-500" />
                                                      Positive Issues
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="text-3xl font-bold">
                                                      {/* {Math.round((repository.issues.total * repository.sentiment.positive) / 100).toLocaleString()} */}
                                                </div>
                                                <p className="text-sm text-muted-foreground">{repository.sentiment.positive}% of all issues</p>
                                          </CardContent>
                                    </Card>
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <MessageSquare className="h-5 w-5 text-blue-500" />
                                                      Neutral Issues
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="text-3xl font-bold">
                                                      {/* {Math.round((repository.issues.total * repository.sentiment.neutral) / 100).toLocaleString()} */}
                                                </div>
                                                <p className="text-sm text-muted-foreground">{repository.sentiment.neutral}% of all issues</p>
                                          </CardContent>
                                    </Card>
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <ThumbsDown className="h-5 w-5 text-red-500" />
                                                      Negative Issues
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="text-3xl font-bold">
                                                      {/* {Math.round((repository.issues.total * repository.sentiment.negative) / 100).toLocaleString()} */}
                                                </div>
                                                <p className="text-sm text-muted-foreground">{repository.sentiment.negative}% of all issues</p>
                                          </CardContent>
                                    </Card>
                              </div>
                        </TabsContent>
                  </Tabs>
            </div>
      )
}

