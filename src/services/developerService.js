import { collection, addDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/config";

export async function generateTestData(userId) {
  try {
    // Get all user's habits
    const habitsQuery = query(
      collection(db, "habits"),
      where("userId", "==", userId)
    );

    const habitsSnapshot = await getDocs(habitsQuery);
    const habits = habitsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    if (habits.length === 0) {
      alert("Please create some habits first.");
      return;
    }

    // Generate last 30 days
    for (let day = 29; day >= 0; day--) {
      const date = new Date();
      date.setDate(date.getDate() - day);

      const dateString = date.toISOString().split("T")[0];

      for (const habit of habits) {
        // 75% chance the habit was logged
        if (Math.random() < 0.75) {

          const completed = Math.random() < 0.8;

          await addDoc(collection(db, "entries"), {
            userId,
            habitId: habit.id,
            habitName: habit.name,
            date: dateString,
            score: completed ? habit.points : -Math.abs(habit.points),
            timestamp: date,
          });
        }
      }
    }

    alert("✅ 30 days of test data generated!");

  } catch (error) {
    console.log(error);
    alert("Something went wrong.");
  }
}