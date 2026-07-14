sed -i '475,528c\
  // Bookings State\
  const [bookings, setBookings] = useState<Booking[]>([]);\
\
  // Messages / Chat State\
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);' src/App.tsx
