//! Entry classification: magic bytes first, extension fallback.
use crate::Kind;

/// Bytes of an entry's head that [`kind_of`] needs.
pub const HEAD_LEN: usize = 32;

/// Classify an entry from its path and the first [`HEAD_LEN`] bytes (or fewer).
///
/// Magic wins over the extension: the OBB's `.wav`/`.mp3`/`.m4a`/`.caf` files
/// are all Ogg. Extension-only kinds (`xnm`, `xic`, `mmf`...) have no magic.
pub fn kind_of(path: &str, head: &[u8]) -> Kind {
    let name = path.rsplit('/').next().unwrap_or(path).to_ascii_lowercase();
    let ext = name.rsplit_once('.').map_or("", |(_, ext)| ext);
    let by_name = kind_from_name(&name, ext);
    let kind = match (by_name, kind_from_magic(head, ext)) {
        (Some(named @ (Kind::StringTable | Kind::Atlas | Kind::Animation | Kind::Kapd)), _) => {
            Some(named)
        }
        (Some(Kind::JsonGz), Some(Kind::Gzip)) => Some(Kind::JsonGz),
        (named, magic) => magic.or(named),
    };
    match kind {
        Some(Kind::Text) if head.contains(&0) => Kind::Unknown,
        Some(kind) => kind,
        None => Kind::Unknown,
    }
}

fn kind_from_magic(head: &[u8], ext: &str) -> Option<Kind> {
    match head {
        [0x89, b'P', b'N', b'G', ..] => Some(Kind::Png),
        [0xFF, 0xD8, 0xFF, ..] => Some(Kind::Jpeg),
        [b'G', b'I', b'F', b'8', ..] => Some(Kind::Gif),
        [b'I', b'I', 0x2A, 0x00, ..] | [b'M', b'M', 0x00, 0x2A, ..] => Some(Kind::Tiff),
        [b'O', b'g', b'g', b'S', ..] => Some(Kind::Ogg),
        [
            b'R',
            b'I',
            b'F',
            b'F',
            _,
            _,
            _,
            _,
            b'W',
            b'A',
            b'V',
            b'E',
            ..,
        ] => Some(Kind::Wav),
        [_, _, _, _, b'f', b't', b'y', b'p', ..] => Some(Kind::M4a),
        [b'I', b'D', b'3', ..] => Some(Kind::Mp3),
        [0x1F, 0x8B, ..] => Some(Kind::Gzip),
        [b'b', b'p', b'l', b'i', b's', b't', ..] => Some(Kind::Unknown),
        [b'O', b'T', b'T', b'O', ..] | [b't', b't', b'c', b'f', ..] => Some(Kind::Font),
        [0x00, 0x01, 0x00, 0x00, ..] if ext == "ttf" => Some(Kind::Font),
        [0xFF, second, ..] => frame_sync_kind(*second),
        _ => xml_by_content(head),
    }
}

/// ADTS (`0xFFF1`/`0xFFF9`, layer bits 00) versus MPEG layer III frame sync.
fn frame_sync_kind(second: u8) -> Option<Kind> {
    let layer = (second >> 1) & 0b11;
    let version = (second >> 3) & 0b11;
    match (second & 0xF0, layer, version) {
        (0xF0, 0, _) => Some(Kind::Aac),
        (0xE0 | 0xF0, 1, 0 | 2 | 3) if second & 0xE0 == 0xE0 => Some(Kind::Mp3),
        _ => None,
    }
}

fn xml_by_content(head: &[u8]) -> Option<Kind> {
    let body = head.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(head);
    body.starts_with(b"<?xml").then_some(Kind::Xml)
}

fn kind_from_name(name: &str, ext: &str) -> Option<Kind> {
    match ext {
        "png" => Some(Kind::Png),
        "jpg" | "jpeg" => Some(Kind::Jpeg),
        "gif" => Some(Kind::Gif),
        "tif" | "tiff" => Some(Kind::Tiff),
        "ogg" | "oga" => Some(Kind::Ogg),
        "dta" | "aac" => Some(Kind::Aac),
        "mp3" => Some(Kind::Mp3),
        "wav" => Some(Kind::Wav),
        "m4a" => Some(Kind::M4a),
        "json" => Some(Kind::Json),
        "gz" if name.ends_with(".json.gz") => Some(Kind::JsonGz),
        "gz" => Some(Kind::Gzip),
        "xml" | "plist" => Some(Kind::Xml),
        "txt" | "css" | "csv" | "sty" => Some(Kind::Text),
        "xic" => Some(Kind::Atlas),
        "xnm" => Some(Kind::Animation),
        "mmf" | "mma" | "mmt" => Some(Kind::Kapd),
        "ttf" | "otf" => Some(Kind::Font),
        "bin" if name.starts_with("text__") => Some(Kind::StringTable),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ADTS: &[u8] = &[0xFF, 0xF9, 0x50, 0xA0, 0x1F, 0xFC];

    #[test]
    fn magic_beats_extension() {
        assert_eq!(kind_of("s/a.caf", b"OggS\0\x02"), Kind::Ogg);
        assert_eq!(kind_of("s/a.wav", b"OggS\0\x02"), Kind::Ogg);
        assert_eq!(kind_of("s/a.mp3", b"OggS\0\x02"), Kind::Ogg);
        assert_eq!(kind_of("s/a.png", b"\x89PNG\r\n\x1a\n"), Kind::Png);
        assert_eq!(kind_of("s/noext", b"\x89PNG\r\n\x1a\n"), Kind::Png);
        assert_eq!(kind_of("s/a.jpg", &[0xFF, 0xD8, 0xFF, 0xE1]), Kind::Jpeg);
        assert_eq!(kind_of("s/a.m4a", b"\0\0\0\x20ftypM4A "), Kind::M4a);
    }

    #[test]
    fn tiff_both_endians() {
        assert_eq!(kind_of("a.tif", b"II*\0\x08\0"), Kind::Tiff);
        assert_eq!(kind_of("a.tif", b"MM\0*\0\0"), Kind::Tiff);
        assert_eq!(kind_of("a.tif", b""), Kind::Tiff);
    }

    #[test]
    fn adts_and_mp3_frame_sync() {
        assert_eq!(kind_of("a.dta", ADTS), Kind::Aac);
        assert_eq!(kind_of("a.dta", &[0xFF, 0xF1, 0x50, 0x60]), Kind::Aac);
        assert_eq!(kind_of("a.bin", &[0xFF, 0xFB, 0x90, 0x00]), Kind::Mp3);
        assert_eq!(kind_of("a.mp3", b"ID3\x03\0"), Kind::Mp3);
    }

    #[test]
    fn gzip_variants() {
        let gz = [0x1F, 0x8B, 0x08, 0x00];
        assert_eq!(kind_of("l/en_US.json.gz", &gz), Kind::JsonGz);
        assert_eq!(kind_of("l/data.gz", &gz), Kind::Gzip);
        assert_eq!(kind_of("l/blob", &gz), Kind::Gzip);
    }

    #[test]
    fn extension_only_kinds() {
        assert_eq!(kind_of("r/text__en.bin", &[0, 2, 0, 9]), Kind::StringTable);
        assert_eq!(
            kind_of("r/mini_game_480.bin", &[0x13, 0, 4, 0x46]),
            Kind::Unknown
        );
        assert_eq!(kind_of("a/atlas.xic", &[0, 1, 4, 0x43]), Kind::Atlas);
        assert_eq!(kind_of("a/anim.xnm", &[0, 1, 0, 0]), Kind::Animation);
        assert_eq!(kind_of("s/room.mmf", b"x\x9c\0\0"), Kind::Kapd);
        assert_eq!(kind_of("s/room.mma", b"KAPD"), Kind::Kapd);
    }

    #[test]
    fn fonts_text_and_unknown() {
        assert_eq!(kind_of("f/a.otf", b"OTTO\0\x0b"), Kind::Font);
        assert_eq!(kind_of("f/a.ttf", &[0, 1, 0, 0, 0, 0x0c]), Kind::Font);
        assert_eq!(kind_of("a.xml", b"<?xml version"), Kind::Xml);
        assert_eq!(kind_of("a.plist", b"<plist>"), Kind::Xml);
        assert_eq!(kind_of("a.json", b"{\"a\":1}"), Kind::Json);
        assert_eq!(kind_of("a.txt", b"hello"), Kind::Text);
        assert_eq!(kind_of("a.csv", b""), Kind::Text);
        assert_eq!(
            kind_of("res/default.sty", &[1, 0, 0, 0, 2, 0]),
            Kind::Unknown
        );
        assert_eq!(
            kind_of("res/bundled.crc", &[0, 0x0b, b'd', b'e']),
            Kind::Unknown
        );
        assert_eq!(
            kind_of("DAK.data", &[0x08, 0x9e, 0x15, 0xba]),
            Kind::Unknown
        );
    }
}
