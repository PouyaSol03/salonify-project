# from datetime import datetime, timedelta
# from .models import TimeSlot
#
# def generate_time_slots(working_day):
#     """
#     تولید تایم‌ها بر اساس بازه ساعت باز و خدمات سالن.
#     """
#     if working_day.is_closed:
#         return
#
#     salon_services = working_day.salon.services.all()
#     current_datetime = datetime.combine(working_day.date, working_day.opening_time)
#     closing_datetime = datetime.combine(working_day.date, working_day.closing_time)
#
#     TimeSlot.objects.filter(working_day=working_day).delete()  # پاک کردن تایم‌های قبلی
#
#     while current_datetime < closing_datetime:
#         for service in salon_services:
#             end_time = current_datetime + service.duration
#             if end_time > closing_datetime:
#                 continue
#
#             ts = TimeSlot.objects.create(
#                 working_day=working_day,
#                 start_time=current_datetime.time(),
#                 end_time=end_time.time(),
#                 price=service.price,
#                 duration_override=None
#             )
#             ts.services.add(service)
#         current_datetime += timedelta(minutes=30)  # فاصله شروع تایم بعدی (می‌تواند داینامیک باشد)
