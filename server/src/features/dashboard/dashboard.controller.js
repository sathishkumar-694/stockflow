import * as dashboardService from './dashboard.service.js'

export async function getSummary(request, response) {
  const summary = await dashboardService.getDashboardSummary({
    userId: request.auth.userId,
  })
  response.status(200).json({ data: summary })
}

