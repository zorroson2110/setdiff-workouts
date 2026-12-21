export const strong = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (kg);Reps;Distance (meters);Seconds;Notes
1;2026-11-12 08:00:00;Pull;2700;Row;1;40;8;;;"easy; steady"
1;2026-11-12 08:00:00;Pull;2700;Row;2;40;8;;;
1;2026-11-12 08:00:00;Pull;2700;Curl;1;12,5;10;;;
1;2026-11-12 08:00:00;Pull;2700;Bike;1;;;8000;1000;`
export const hevy = `title,start_time,end_time,exercise_title,set_index,weight_kg,reps,distance_km,duration_seconds
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Row,0,40,8,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Row,1,40,8,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Curl,0,12.5,10,,
Pull,12 Nov 2026 08:00,12 Nov 2026 08:45,Bike,0,,,8,1000`
export const damaged = hevy.replaceAll('08:45','08:00').replace(/.*Row,1.*\n/,'').replace('12.5','25')
