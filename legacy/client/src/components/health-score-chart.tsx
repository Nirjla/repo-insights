import { HealthTrend } from "../lib/services/health.service"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

interface HealthScoreChartProps {
      data: HealthTrend[]
}

export function HealthScoreChart({ data }: HealthScoreChartProps) {
      // Format the data for the chart
      const formattedData = data.map(item => ({
            date: new Date(item.date).toLocaleDateString(),
            score: item.score
      }))

      return (
            <ResponsiveContainer width="100%" height={350}>
                  <LineChart data={formattedData}>
                        <XAxis
                              dataKey="date"
                              stroke="#888888"
                              fontSize={12}
                              tickLine={false}
                              axisLine={false}
                        />
                        <YAxis
                              stroke="#888888"
                              fontSize={12}
                              tickLine={false}
                              axisLine={false}
                              domain={[0, 100]}
                              tickFormatter={(value) => `${value}%`}
                        />
                        <Tooltip
                              content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                          return (
                                                <div className="rounded-lg border bg-background p-2 shadow-sm">
                                                      <div className="grid grid-cols-2 gap-2">
                                                            <div className="flex flex-col">
                                                                  <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                                        Date
                                                                  </span>
                                                                  <span className="font-bold text-muted-foreground">
                                                                        {payload[0].payload.date}
                                                                  </span>
                                                            </div>
                                                            <div className="flex flex-col">
                                                                  <span className="text-[0.70rem] uppercase text-muted-foreground">
                                                                        Health Score
                                                                  </span>
                                                                  <span className="font-bold">
                                                                        {payload[0].value}%
                                                                  </span>
                                                            </div>
                                                      </div>
                                                </div>
                                          )
                                    }
                                    return null
                              }}
                        />
                        <Line
                              type="monotone"
                              dataKey="score"
                              stroke="#0ea5e9"
                              strokeWidth={2}
                              activeDot={{ r: 6 }}
                        />
                  </LineChart>
            </ResponsiveContainer>
      )
}

