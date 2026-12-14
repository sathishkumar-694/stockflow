import * as dashboardRepository from './dashboard.repository.js'

export function getDashboardSummary({ userId }) {
  return dashboardRepository.getDashboardSummary({ userId })
}

