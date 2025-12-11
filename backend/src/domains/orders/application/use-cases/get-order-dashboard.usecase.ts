import { Inject, Injectable } from "@nestjs/common";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  OrderDashboardResponse,
  OrderDashboardData,
} from "../dto/order-dashboard-response.dto";
import { GetOrderDashboardDto } from "../dto/get-order-dashboard.dto";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";

@Injectable()
export class GetOrderDashboardUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(
    payload: GetOrderDashboardDto,
  ): Promise<OrderDashboardResponse> {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );
    const todayEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );

    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(yesterdayStart);
    yesterdayEnd.setHours(23, 59, 59, 999);

    const currentDay = now.getDay();
    const diff = currentDay === 0 ? -6 : 1 - currentDay;
    const thisWeekStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diff,
      0,
      0,
      0,
      0,
    );
    const thisWeekEnd = new Date(now);

    const previousWeekStart = new Date(thisWeekStart);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);
    const previousWeekEnd = new Date(thisWeekStart);
    previousWeekEnd.setDate(previousWeekEnd.getDate() - 1);
    previousWeekEnd.setHours(23, 59, 59, 999);

    const thisMonthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0,
    );
    const thisMonthEnd = new Date(now);

    const previousMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1,
      0,
      0,
      0,
      0,
    );
    const previousMonthEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
      999,
    );

    const getStatsForRange = async (start: Date, end: Date) => {
      const result = await this.orderRepository.getDashboardStats({
        start,
        end,
      });
      return {
        orderCount: parseInt(result.orderCount || "0", 10),
        totalAmount: parseFloat(result.totalAmount || "0"),
        productCount: parseInt(result.productCount || "0", 10),
      };
    };

    const [today, yesterday, thisWeek, previousWeek, thisMonth, previousMonth] =
      await Promise.all([
        getStatsForRange(todayStart, todayEnd),
        getStatsForRange(yesterdayStart, yesterdayEnd),
        getStatsForRange(thisWeekStart, thisWeekEnd),
        getStatsForRange(previousWeekStart, previousWeekEnd),
        getStatsForRange(thisMonthStart, thisMonthEnd),
        getStatsForRange(previousMonthStart, previousMonthEnd),
      ]);

    const summary: OrderDashboardData = {
      today,
      yesterday,
      thisWeek,
      previousWeek,
      thisMonth,
      previousMonth,
    };

    const trendStart = payload.fromDate
      ? new Date(payload.fromDate)
      : thisWeekStart;
    const trendEnd = payload.toDate ? new Date(payload.toDate) : thisWeekEnd;

    const trendDates: Date[] = [];
    const cursor = new Date(trendStart);
    cursor.setHours(0, 0, 0, 0);
    const end = new Date(trendEnd);
    end.setHours(23, 59, 59, 999);

    while (cursor <= end) {
      trendDates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    const trendPromises = trendDates.map(async (date) => {
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayStats = await this.orderRepository.getDashboardStats({
        start: dayStart,
        end: dayEnd,
      });

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return {
        date: `${year}-${month}-${day}`,
        orderCount: parseInt(dayStats.orderCount || "0", 10),
        totalAmount: parseFloat(dayStats.totalAmount || "0"),
        productCount: parseInt(dayStats.productCount || "0", 10),
      };
    });

    const trend = await Promise.all(trendPromises);

    return { summary, trend };
  }
}
