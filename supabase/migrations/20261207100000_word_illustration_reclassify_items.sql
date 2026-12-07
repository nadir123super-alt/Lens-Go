-- These two concrete camera words were incorrectly classified as non-drawable
-- before the classifier explicitly allowed clothing and household fixtures.
-- Remove only their negative cache entries; the next request reclassifies them.
delete from public.word_illustrations
where style_version='natural-object-48-v2' and status='skipped'
  and (word,translation) in (('clothing','衣物'),('window','窗户'));
