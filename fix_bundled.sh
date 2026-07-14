sed -i '474,498c\
  const [bundledItems, setBundledItems] = useState<{ vendor: Vendor; service: VendorServiceItem }[]>([]);' src/App.tsx
