//! `.xnm` frame animations, read by `sdr::FrameAnimation::load`
//! (libApplication.so @ 0x8b04b0).
//!
//! ```text
//! u16       frame count
//! frame*    u16 x, u16 y, u16 w, u16 h   (source rectangle in the image, pixels)
//!           u8 len, image file name      (PString)
//! u16       animation (clip) count
//! clip*     u8 len, clip name            (PString)
//!           u16 step count
//!           step*  u16 frame             (index into the frame list)
//!                  i32 duration          (milliseconds; the loader multiplies by 0.001)
//!                  i16 offsetX, i16 offsetY  (pixel offset added when drawing the frame)
//! ```
//!
//! All integers are big-endian; the file ends exactly after the last step. Image
//! names are prefixed by the `.xnm`'s own directory (substring up to the last `/`)
//! before texture lookup, so images live next to the animation file.
//!
//! JSON shape (camelCase): `{ images: [string], frames: [{ image, x, y, w, h }],
//! animations: [{ name, steps: [{ frame, durationMs, offsetX, offsetY }] }] }`.
//! `images` lists the distinct image names in first-use order.
//!
//! Unknown: what the engine uses clip order for beyond lookup by name, and whether
//! the sign of the i16 offsets can be negative (none observed). 5 of 10110 frame
//! rects spill 1-2 px past their PNG, so containment is not guaranteed.
use std::collections::HashSet;

use serde::Serialize;

use super::Reader;
use crate::Result;

const FORMAT: &str = "animation";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Frame {
    pub image: String,
    pub x: u16,
    pub y: u16,
    pub w: u16,
    pub h: u16,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Step {
    pub frame: u16,
    pub duration_ms: i32,
    pub offset_x: i16,
    pub offset_y: i16,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Clip {
    pub name: String,
    pub steps: Vec<Step>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Animation {
    pub images: Vec<String>,
    pub frames: Vec<Frame>,
    pub animations: Vec<Clip>,
}

fn read_frame(reader: &mut Reader) -> Result<Frame> {
    Ok(Frame {
        x: reader.u16("frame x")?,
        y: reader.u16("frame y")?,
        w: reader.u16("frame width")?,
        h: reader.u16("frame height")?,
        image: reader.pstring("frame image")?,
    })
}

fn read_clip(reader: &mut Reader) -> Result<Clip> {
    let name = reader.pstring("clip name")?;
    let count = reader.u16("step count")?;
    let mut steps = Vec::with_capacity(usize::from(count).min(1024));
    for _ in 0..count {
        steps.push(Step {
            frame: reader.u16("step frame")?,
            duration_ms: reader.i32("step duration")?,
            offset_x: reader.i16("step offset x")?,
            offset_y: reader.i16("step offset y")?,
        });
    }
    Ok(Clip { name, steps })
}

/// Parses a `.xnm` animation; fails on truncation, bad UTF-8 or trailing bytes.
pub fn parse(bytes: &[u8]) -> Result<Animation> {
    let mut reader = Reader::new(FORMAT, bytes);
    let frame_count = reader.u16("frame count")?;
    let mut frames = Vec::with_capacity(usize::from(frame_count).min(bytes.len() / 9));
    for _ in 0..frame_count {
        frames.push(read_frame(&mut reader)?);
    }
    let clip_count = reader.u16("animation count")?;
    let mut animations = Vec::with_capacity(usize::from(clip_count).min(bytes.len() / 3));
    for _ in 0..clip_count {
        animations.push(read_clip(&mut reader)?);
    }
    reader.finish()?;
    let mut seen = HashSet::new();
    let images = frames
        .iter()
        .filter(|frame| seen.insert(frame.image.as_str()))
        .map(|frame| frame.image.clone())
        .collect();
    Ok(Animation {
        images,
        frames,
        animations,
    })
}
