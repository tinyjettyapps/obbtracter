use std::io::Cursor;

use symphonia::core::codecs::audio::AudioDecoderOptions;
use symphonia::core::errors::Error as SymphoniaError;
use symphonia::core::formats::probe::Hint;
use symphonia::core::formats::{FormatOptions, TrackType};
use symphonia::core::io::MediaSourceStream;
use symphonia::core::meta::MetadataOptions;

use crate::{Error, Kind, Result};

const FORMAT: &str = "audio";
const WAV_HEADER_LEN: usize = 44;

/// Decode Ogg/ADTS/MP3/M4A/WAV bytes and return a 16-bit PCM WAV file.
pub fn to_wav(kind: Kind, bytes: Vec<u8>) -> Result<Vec<u8>> {
    let decoded = decode_pcm(kind, bytes)?;
    Ok(wav_file(&decoded))
}

/// Interleaved 16-bit samples with their layout.
struct Pcm {
    rate: u32,
    channels: u16,
    samples: Vec<i16>,
}

fn decode_pcm(kind: Kind, bytes: Vec<u8>) -> Result<Pcm> {
    let stream = MediaSourceStream::new(Box::new(Cursor::new(bytes)), Default::default());
    let mut hint = Hint::new();
    if let Some(extension) = hint_extension(kind) {
        hint.with_extension(extension);
    }
    let mut format = symphonia::default::get_probe()
        .probe(
            &hint,
            stream,
            FormatOptions::default(),
            MetadataOptions::default(),
        )
        .map_err(|e| Error::decode(FORMAT, format!("probe: {e}")))?;
    let track = format
        .default_track(TrackType::Audio)
        .ok_or_else(|| Error::decode(FORMAT, "no audio track"))?;
    let params = track
        .codec_params
        .as_ref()
        .and_then(|params| params.audio())
        .ok_or_else(|| Error::decode(FORMAT, "missing audio codec parameters"))?;
    let track_id = track.id;
    let mut decoder = symphonia::default::get_codecs()
        .make_audio_decoder(params, &AudioDecoderOptions::default())
        .map_err(|e| Error::decode(FORMAT, format!("codec: {e}")))?;

    let mut pcm = Pcm {
        rate: 0,
        channels: 0,
        samples: Vec::new(),
    };
    let mut packet_samples: Vec<i16> = Vec::new();
    loop {
        let packet = match format.next_packet() {
            Ok(Some(packet)) => packet,
            Ok(None) => break,
            Err(SymphoniaError::IoError(_)) if !pcm.samples.is_empty() => break,
            Err(e) => return Err(Error::decode(FORMAT, format!("read: {e}"))),
        };
        if packet.track_id != track_id {
            continue;
        }
        match decoder.decode(&packet) {
            Ok(buffer) => {
                let spec = buffer.spec();
                pcm.rate = spec.rate();
                pcm.channels = u16::try_from(spec.channels().count()).unwrap_or(u16::MAX);
                buffer.copy_to_vec_interleaved(&mut packet_samples);
                pcm.samples.extend_from_slice(&packet_samples);
            }
            Err(SymphoniaError::DecodeError(_) | SymphoniaError::IoError(_)) => {}
            Err(e) => return Err(Error::decode(FORMAT, format!("decode: {e}"))),
        }
    }
    match pcm.samples.is_empty() || pcm.channels == 0 {
        true => Err(Error::decode(FORMAT, "no samples decoded")),
        false => Ok(pcm),
    }
}

fn hint_extension(kind: Kind) -> Option<&'static str> {
    match kind {
        Kind::Ogg => Some("ogg"),
        Kind::Aac => Some("aac"),
        Kind::Mp3 => Some("mp3"),
        Kind::M4a => Some("m4a"),
        Kind::Wav => Some("wav"),
        _ => None,
    }
}

fn wav_file(pcm: &Pcm) -> Vec<u8> {
    let data_len = (pcm.samples.len() * 2) as u32;
    let block_align = pcm.channels * 2;
    let mut wav = Vec::with_capacity(WAV_HEADER_LEN + data_len as usize);
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&(36 + data_len).to_le_bytes());
    wav.extend_from_slice(b"WAVEfmt ");
    wav.extend_from_slice(&16u32.to_le_bytes());
    wav.extend_from_slice(&1u16.to_le_bytes());
    wav.extend_from_slice(&pcm.channels.to_le_bytes());
    wav.extend_from_slice(&pcm.rate.to_le_bytes());
    wav.extend_from_slice(&(pcm.rate * u32::from(block_align)).to_le_bytes());
    wav.extend_from_slice(&block_align.to_le_bytes());
    wav.extend_from_slice(&16u16.to_le_bytes());
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&data_len.to_le_bytes());
    wav.extend(pcm.samples.iter().flat_map(|sample| sample.to_le_bytes()));
    wav
}
