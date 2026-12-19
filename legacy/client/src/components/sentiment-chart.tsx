
import { useEffect, useState } from "react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

// Generate sample data for the sentiment chart
const generateData = () => {
      const data = []
      const now = new Date()

      for (let i = 29; i >= 0; i--) {
            const date = new Date(now)
            date.setDate(date.getDate() - i)

            // Generate sentiment percentages with some variation
            const basePositive = 65
            const baseNeutral = 25
            const baseNegative = 10

            const variation = Math.sin(i / 5) * 10

            let positive = Math.round(basePositive + variation * 0.5)
            let neutral = Math.round(baseNeutral - variation * 0.3)
            let negative = 100 - positive - neutral

            // Ensure values are reasonable
            positive = Math.max(40, Math.min(80, positive))
            neutral = Math.max(10, Math.min(40, neutral))
            negative = Math.max(5, Math.min(30, negative))

            // Normalize to ensure they sum to 100
            const total = positive + neutral + negative
            positive = Math.round((positive / total) * 100)
            neutral = Math.round((neutral / total) * 100)
            negative = 100 - positive - neutral

            data.push({
                  date: date.toISOString().split("T")[0],
                  positive,
                  neutral,
                  negative,
            })
      }

      return data
}

export function SentimentChart() {
      const [data, setData] = useState<any[]>([])

      useEffect(() => {
            setData(generateData())
      }, [])

      const formatDate = (dateStr: string) => {
            const date = new Date(dateStr)
            return `${date.getDate()}/${date.getMonth() + 1}`
      }

      return (
            <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                              <XAxis
                                    dataKey="date"
                                    tickFormatter={formatDate}
                                    stroke="#888888"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                              />
                              <YAxis
                                    domain={[0, 100]}
                                    stroke="#888888"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `${value}%`}
                              />
                              <Tooltip
                                    content={({ active, payload }) => {
                                          if (active && payload && payload.length) {
                                                const data = payload[0].payload
                                                return (
                                                      <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                            <div className="grid grid-cols-2 gap-2">
                                                                  <div className="flex flex-col">
                                                                        <span className="text-[0.70rem] uppercase text-muted-foreground">Date</span>
                                                                        <span className="font-bold text-muted-foreground">{formatDate(data.date)}</span>
                                                                  </div>
                                                                  <div className="flex flex-col">
                                                                        <span className="text-[0.70rem] uppercase text-green-500">Positive</span>
                                                                        <span className="font-bold text-green-500">{data.positive}%</span>
                                                                  </div>
                                                                  <div className="flex flex-col">
                                                                        <span className="text-[0.70rem] uppercase text-blue-500">Neutral</span>
                                                                        <span className="font-bold text-blue-500">{data.neutral}%</span>
                                                                  </div>
                                                                  <div className="flex flex-col">
                                                                        <span className="text-[0.70rem] uppercase text-red-500">Negative</span>
                                                                        <span className="font-bold text-red-500">{data.negative}%</span>
                                                                  </div>
                                                            </div>
                                                      </div>
                                                )
                                          }
                                          return null
                                    }}
                              />
                              <Area type="monotone" dataKey="positive" stackId="1" stroke="#22c55e" fill="#22c55e" fillOpacity={0.6} />
                              <Area type="monotone" dataKey="neutral" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                              <Area type="monotone" dataKey="negative" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} />
                        </AreaChart>
                  </ResponsiveContainer>
            </div>
      )
}

