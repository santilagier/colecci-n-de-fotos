-- ==========================================
-- ALBUMS FEATURE MIGRATION (SIMPLIFIED)
-- ==========================================
-- Run this FIRST to test if basic table creation works

-- Step 1: Create albums table (without foreign key to photos)
CREATE TABLE IF NOT EXISTS albums (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_photo_id UUID,  -- No FK constraint yet
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Create album_photos junction table (without FK to photos)
CREATE TABLE IF NOT EXISTS album_photos (
  album_id UUID REFERENCES albums(id) ON DELETE CASCADE NOT NULL,
  photo_id UUID,  -- No FK constraint yet - will add after verifying photos table exists
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (album_id, photo_id)
);

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_albums_user_id ON albums(user_id);
CREATE INDEX IF NOT EXISTS idx_albums_created_at ON albums(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_album_photos_album_id ON album_photos(album_id);
CREATE INDEX IF NOT EXISTS idx_album_photos_photo_id ON album_photos(photo_id);

-- Step 4: Enable RLS
ALTER TABLE albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE album_photos ENABLE ROW LEVEL SECURITY;

-- Step 5: Create policies
DROP POLICY IF EXISTS "Users can view their own albums" ON albums;
CREATE POLICY "Users can view their own albums"
  ON albums FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own albums" ON albums;
CREATE POLICY "Users can create their own albums"
  ON albums FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own albums" ON albums;
CREATE POLICY "Users can update their own albums"
  ON albums FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own albums" ON albums;
CREATE POLICY "Users can delete their own albums"
  ON albums FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their album photos" ON album_photos;
CREATE POLICY "Users can view their album photos"
  ON album_photos FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM albums 
      WHERE albums.id = album_photos.album_id 
      AND albums.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage their album photos" ON album_photos;
CREATE POLICY "Users can manage their album photos"
  ON album_photos FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM albums 
      WHERE albums.id = album_photos.album_id 
      AND albums.user_id = auth.uid()
    )
  );

-- Step 6: Create trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_albums_updated_at ON albums;
CREATE TRIGGER update_albums_updated_at
  BEFORE UPDATE ON albums
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Verification
SELECT 'Albums table created successfully!' AS status;
